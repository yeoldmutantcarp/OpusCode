# OpusCode

**A free, open-source, local-first AI coding workspace.**

OpusCode is a Windows desktop coding assistant that uses a model running on your own computer. It includes built-in search of the public Hugging Face Hub so you can discover coding models, check their licences and formats, then connect a compatible local model server.

> **Model clarification:** OpusCode is the application's name. This version does not connect to Claude Opus and does not claim another model is Claude. It runs local models instead; no Anthropic or Hugging Face hosted inference API key is built into the application.

## Features

- Windows desktop workspace built with Python and Tkinter.
- Hugging Face Hub search for open text-generation and coding models.
- Connect to a local OpenAI-compatible chat endpoint (default example: Ollama at `http://localhost:11434/v1`).
- Project explorer and text-file context for coding conversations.
- **Ask** mode for questions, **Plan** mode for implementation plans, and **Build** mode for structured file proposals.
- Review a unified diff before changing anything.
- Apply approved changes only; replaced/deleted files are backed up under `.opuscode_backups/`.
- No automatic shell-command execution. Suggested commands can be copied for inspection.
- No API key or paid OpusCode subscription is required.

## Costs

OpusCode itself is free and has no subscription. Model inference runs on your own computer, so the app does not send prompts to a paid hosted inference provider. You need a compatible local model runtime and model file; downloads can be large, hardware requirements vary, and each model's licence applies. Hugging Face search is a public catalogue lookup, not free hosted inference.

## Run on Windows

1. Install Python 3.10 or newer from [python.org](https://www.python.org/downloads/windows/) and enable **Add Python to PATH**.
2. Download this repository as a ZIP and extract it.
3. Double-click `run_opuscode.bat`.
4. Start a compatible local model server and set its URL and model name in **Local settings**.
5. Open a project folder and choose Ask, Plan, or Build.
6. In Build mode, inspect each proposed file diff and click **Apply all** only when you approve it.

The application uses Python's standard library at runtime. Tkinter is included with most standard Windows Python installers.

## Local model endpoint

OpusCode expects an OpenAI-compatible endpoint with a `/chat/completions` route. Defaults:

- Base URL: `http://localhost:11434/v1`
- Example model name: `qwen2.5-coder:1.5b`

The model name is only an example; use the identifier exposed by your local runtime. The model server must already be running. Some models do not support tool/function calling; Ask and Plan need only chat completions, while Build works best with tool-call support.

## Search Hugging Face models

Click **Find HF models** and search for something such as `Qwen coder GGUF`. OpusCode queries the public Hugging Face Hub catalogue and opens the selected model's page in your browser. Check the model licence, size, format, hardware requirements, and local-runtime compatibility before downloading it. This search does not run the model remotely.

## Build a Windows EXE

A GitHub Actions workflow runs the tests and builds `OpusCode.exe` for Windows when code is pushed to `main`. Once the workflow succeeds, download the `OpusCode-Windows` artifact from the Actions run. You can also run `build_windows_exe.bat` on Windows; it builds `dist/OpusCode.exe`.

## Safety and privacy

- No cloud AI requests or hosted inference API keys are built into this version.
- Project context excludes `.env*`, common credential filenames, private-key/certificate extensions, hidden directories, caches, and build output.
- Model-generated paths are validated against traversal and sensitive paths.
- Changes are previews until the user explicitly approves them.
- Existing files are backed up before replacement or deletion.
- Suggested terminal commands are never executed automatically.
- Review diffs and keep a backup of important work before approving generated changes.

## Readable source

The compact `opuscode.py` launcher contains the application source. Run:

```powershell
python tools/unpack_source.py
```

This writes a readable `opuscode_source.py` alongside the launcher. The downloadable source ZIP also includes the readable source directly.

## Project structure

```text
OpusCode/
├── .github/workflows/build-windows.yml
├── tests/test_core.py
├── tools/unpack_source.py
├── opuscode.py
├── run_opuscode.bat
├── build_windows_exe.bat
├── requirements.txt
└── README.md
```

## Licence

MIT. See [LICENSE](LICENSE).
