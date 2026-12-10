# First working slice

The prototype stored one sourced relationship in a temporary native Relate file. A local Python request handler invoked the official CLI in read-only mode. A click in the browser returned the Cypher match and displayed its endpoints.

To replay from the repository root, create `.local/`, then run `python qa/round-1/prototype.py /path/to/relate` and visit `http://127.0.0.1:5178`. The production interface supersedes this small test surface. See `browser.json` and `prototype.png` for the first pass.

