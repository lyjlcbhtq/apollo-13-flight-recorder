"""Expose read-only mission evidence tools over Model Context Protocol stdio."""
from pathlib import Path
import sys
from mcp.server.fastmcp import FastMCP
from flight import DEFAULT_STORE, NODES, packet, read

server = FastMCP("Flight Recorder")
store = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else DEFAULT_STORE


@server.tool()
def list_records() -> list[dict]:
    """Discover the IDs and labels in this Flight Recorder database."""
    return read(store, NODES)


@server.tool()
def inspect_record(node_id: str) -> dict:
    """Read a single flight record, its NASA sources and typed incoming/outgoing links."""
    return packet(store, node_id)


if __name__ == "__main__":
    server.run(transport="stdio")

