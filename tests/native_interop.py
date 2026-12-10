"""Run the stdio handshake and verify that independent clients see identical data."""
import argparse
import asyncio
import hashlib
import json
from pathlib import Path
import subprocess
import sys
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from flight import DEFAULT_STORE, NODES, packet, read  # noqa: E402


def hash_file(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


async def check(store, cli):
    digest = hash_file(store)
    graph = read(store, NODES)
    assert graph and all(n["id"] and n["label"] for n in graph), graph
    witness = next(n for n in graph if packet(store, n["id"])["sources"] and packet(store, n["id"])["links"])
    expected = packet(store, witness["id"])
    args = [str(ROOT / "scripts/flight_mcp.py"), str(store)]
    server = StdioServerParameters(command=sys.executable, args=args)
    async with stdio_client(server) as (reader, writer):
        async with ClientSession(reader, writer) as client:
            meta = await client.initialize()
            names = {t.name for t in (await client.list_tools()).tools}
            assert names == {"list_records", "inspect_record"}
            record = await client.call_tool("inspect_record", {"node_id": witness["id"]})
            assert not record.isError
            assert json.loads(record.content[0].text) == expected
            invalid = await client.call_tool("inspect_record", {"node_id": "does-not-exist"})
            assert invalid.isError
    report = {"store_sha256": digest, "mission_nodes": len(graph), "witness": expected,
              "mcp_server": meta.serverInfo.name, "mcp_tools": sorted(names), "unknown_record_rejected": True}
    if cli:
        cmd = [cli, "--read-only", "-d", str(store), "--json", NODES]
        proc = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", check=True)
        assert json.loads(proc.stdout)["data"] == graph
        report["official_cli_parity"] = len(graph)
        spec = StdioServerParameters(command=cli, args=["serve", "-d", str(store), "--read-only", "--mcp", "stdio"])
        async with stdio_client(spec) as (reader, writer):
            async with ClientSession(reader, writer) as client:
                await client.initialize()
                procedures = (await client.list_tools()).tools
                report["official_mcp_tools"] = [t.name for t in procedures]
                assert report["official_mcp_tools"]
                result = await client.call_tool("read_cypher", {"statement": NODES})
                assert not result.isError and json.loads(result.content[0].text)["rows"] == graph
                report["official_mcp_parity"] = len(graph)
    assert hash_file(store) == digest
    report["store_unchanged"] = True
    return report


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--store", type=Path, default=DEFAULT_STORE)
    parser.add_argument("--cli", help="Optional path to the official Relate executable")
    parser.add_argument("--report", type=Path)
    args = parser.parse_args()
    result = json.dumps(asyncio.run(check(args.store.resolve(), args.cli)), indent=2)
    if args.report:
        args.report.write_text(result + "\n", encoding="utf-8")
    print(result)

