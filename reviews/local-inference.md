# Replay the local model check

The graph chooses the candidate records. A real model receives the question, the typed relationships and the neighboring summaries. Flight Recorder admits the returned option only if it belongs to the candidate set, and then opens the selected record and its source in native Relate. A valid neighbor can still be the wrong next step.

## Reproduce one selection

Our Windows x64 CPU run used llama.cpp build 12977 and Qwen2.5-1.5B-Instruct in Q4_K_M GGUF format. Download the binary for your platform and the model file from their publishers. On Windows, the tested release asset was `llama-b12977-bin-win-cpu-x64.zip`. The 1,117,320,736-byte model has SHA-256 `6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e`. [llama.cpp release](https://github.com/ggml-org/llama.cpp/releases/tag/b12977) · [Pinned model file](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/blob/91cad51170dc346986eccefdc2dd33a9da36ead9/qwen2.5-1.5b-instruct-q4_k_m.gguf)

Install the native Python requirements from the repository README. From its root, place the extracted server in `.local/llama/` and the GGUF in `.local/`, or substitute your own paths. The command starts a localhost-only CPU provider, runs the application's `brief` command, independently checks the selected connection and source, and stops its own provider. The optional model files stay outside the repository.

```sh
python reviews/replay_local_model.py free-return-burn --server .local/llama/llama-server.exe --gguf .local/qwen2.5-1.5b-instruct-q4_k_m.gguf --model Qwen2.5-1.5B-Instruct-Q4_K_M --question "Which connected maneuver shortened the return trip after rounding the Moon?"
```

The observed selection was `pc2-burn`. Native Cypher independently found a `FOLLOWED_BY` relationship, and the follow-up returned the NASA mission summary record.

To leave the model running for the optional browser panel, run this in its own terminal and then start `scripts/workbench.py` using the same model identifier and `http://127.0.0.1:18914/v1/chat/completions`. [Browser and CLI instructions](../README.md)

```sh
.local/llama/llama-server.exe --model .local/qwen2.5-1.5b-instruct-q4_k_m.gguf --alias Qwen2.5-1.5B-Instruct-Q4_K_M --host 127.0.0.1 --port 18914 --threads 4 --ctx-size 4096 --parallel 1 --no-webui
```

## Observed results

| Model | Development questions | Four additional questions | Structurally valid on those four |
| --- | ---: | ---: | ---: |
| Qwen2.5-0.5B-Instruct Q4_K_M | 3/3 after revising the prompt | 1/4 intended follow-ups | 4/4 |
| Qwen2.5-1.5B-Instruct Q4_K_M | 3/3 with the same prompt | 3/4 intended follow-ups | 4/4 |

One development case had a single eligible outgoing verification edge. The four additional questions were selected before testing either model on them. Both models returned a connected but unhelpful node when asked which spacecraft supplied charging power. These counts measure one small Apollo 13 exercise at temperature zero. [0.5B development evidence](model-format-revised.json) · [0.5B additional questions](model-holdout.json) · [1.5B responses for all seven](model-1.5b.json)
