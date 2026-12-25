# OpusCode

**A free, open-source, local-first AI coding workspace.**

OpusCode is a Windows desktop coding assistant that uses a model running on your own computer. It includes a built-in search of the Hugging Face Hub so you can discover open coding models, inspect their licences and formats, then connect a compatible local model server.

> **Model clarification:** OpusCode is the name of this application. This build does not connect to Claude Opus or claim that another model is Claude. Anthropic's Claude services have age and developer requirements; this version keeps inference local instead.

## Features

- Local desktop workspace built with Python and Tkinter; no Node.js, hosted backend, or paid app subscription.
- Hugging Face Hub model search, including popular code-generation models and GGUF repositories.
- Connect to a local OpenAI-compatible chat endpoint (default example: Ollama at `http://localhost:11434/v1`).
- Project explorer and text-file context for coding conversations.
- **Ask** mode for questions, **Plan** mode for implementation plans, and **Build** mode for structured file proposals.
- Review a unified diff before changing anything.
- Apply approved changes only; existing files are backed up under `.opuscode_backups/`.
- No automatic shell-command execution. Suggested commands can be copied for you to inspect and run yourself.
- No API key is required by OpusCode itself. No request is sent to Hugging Face Inference Providers; Hugging Face is used to search public model information.

## Costs

OpusCode has no app licence or subscription. The model runs locally, so OpusCode does not send prompts to a paid hosted inference service. You will need a compatible local model runtime and a model file; model downloads can be large and the model's own licence applies. Hugging Face model search is a public catalogue lookup, not free hosted inference.

## Run on Windows

1. Install Python 3.10 or newer from [python.org](https://www.python.org/downloads/windows/). During installation, enable **Add Python to PATH**.
2. Download this repository as a ZIP and extract it, or clone it with Git.
3. Double-click `run_opuscode.bat`.
4. Set your local model server URL and model name using **Local settings**.
5. Open a project folder and choose Ask, Plan, or Build.
6. In Build mode, inspect the proposed file diffs and click **Apply all** only when you approve them.

The app uses only Python's standard library at runtime. Tkinter is included with most standard Windows Python installers.

## Local model endpoint

OpusCode expects an OpenAI-compatible endpoint with a `/chat/completions` route. The default is:

- Base URL: `http://localhost:11434/v1`
- Example model name: `qwen2.5-coder:1.5b`

For a relatively small starter model, an Ollama installation may run `qwen2.5-coder:1.5b`; use the model identifier your runtime actually exposes. The endpoint and model must already be running locally. The example model name is only a starting value; use the exact model identifier exposed by your runtime. Some local models do not support tool calling. Build mode works best with a model that supports OpenAI-compatible tool/function calls; Ask and Plan modes only require chat completions.

## Search Hugging Face models

Click **Find HF models** and enter a search term such as `Qwen coder GGUF`. OpusCode queries the public Hugging Face Hub model catalogue and opens a selected model's page in your browser. Check each model's licence, size, format, hardware requirements, and local-runtime support before downloading it. Hub search does not run the model remotely.

## Build a Windows EXE

The repository includes a GitHub Actions workflow that builds a Windows executable when code is pushed to `main`. The workflow artifact is downloadable from the successful Actions run. You can also run `build_windows_exe.bat` on Windows; that script installs PyInstaller into your Python environment and builds `dist/OpusCode.exe`.

## Safety and privacy

- No cloud AI requests or API keys are built into this version.
- Project context excludes `.env*`, common credential filenames, private-key/certificate extensions, hidden directories, caches, and build output.
- Model-generated file paths are validated against traversal and sensitive paths.
- Model changes are previews until the user explicitly approves them.
- Existing files are backed up before replacement or deletion.
- Suggested terminal commands are never executed automatically.
- Review the diff and make a backup of important work before approving generated changes.

## Project structure

```text
OpusCode/
├── .github/workflows/build-windows.yml
├── tests/test_core.py
├── opuscode.py
├── run_opuscode.bat
├── build_windows_exe.bat
├── requirements.txt
└── README.md
```

## Licence

MIT. See [LICENSE](LICENSE).
