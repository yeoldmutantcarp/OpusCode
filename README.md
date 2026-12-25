# OpusCode

**A free, open-source, local-first AI coding workspace.**

OpusCode is available as a public GitHub Pages web app and as a Windows desktop app. The web app uses a model server running on your own computer, so it needs no hosted AI backend, paid service, or API key.

> **Model clarification:** OpusCode is the application's name. This version does not connect to Claude Opus or claim another model is Claude. It uses local open coding models instead.

## Public web app

The website is served from:

https://yeoldmutantcarp.github.io/OpusCode/

The web app is in `site/` and is deployed by `.github/workflows/deploy-pages.yml`. For the first publication, open **Repository Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**. Then run the **Deploy OpusCode to GitHub Pages** workflow from the Actions tab. Later changes to `site/` deploy automatically.

## Features

- Public static web app hosted on GitHub Pages.
- Windows desktop app.
- Hugging Face Hub search for open text-generation and coding models.
- Connect to a local OpenAI-compatible chat endpoint (default example: Ollama at `http://localhost:11434/v1`).
- Project folder explorer and local text-file context.
- **Ask** mode for questions, **Plan** mode for implementation plans, and **Build** mode for structured file proposals.
- Review proposed changes before writing to disk.
- Existing files are backed up before replacement or deletion.
- No automatic shell-command execution.
- No API key or paid OpusCode subscription is required.

## Costs and model privacy

OpusCode itself is free and has no subscription. Model inference runs on your own computer, so the app does not send prompts to a paid hosted inference provider. You need a compatible local model runtime and model file; downloads can be large, hardware requirements vary, and each model's licence applies. Hugging Face search is a public catalogue lookup, not free hosted inference.

## Web app setup

1. Open the Pages site in a Chromium-based browser such as Chrome or Edge.
2. Start your local model server and choose the exact model name shown by that server.
3. Open **Model connection**, use the local base URL (for Ollama, `http://localhost:11434/v1`), and click **Test connection**.
4. Click **Open project** and select your project directory.
5. Use Ask, Plan, or Build. In Build mode inspect the proposed contents and choose **Approve & apply** only when you want to write them.

The browser needs permission to read and write the chosen project folder. Folder editing uses the File System Access API, available in Chromium-based browsers. In browsers without writable folder access, the file list is read-only.

### Allowing a GitHub Pages origin to connect to local Ollama on Windows

Ollama restricts browser origins by default. To allow this site:

1. Quit Ollama from its system-tray menu.
2. In Windows, open **Edit environment variables for your account**.
3. Add a user variable named `OLLAMA_ORIGINS` with this value: `https://yeoldmutantcarp.github.io`.
4. Save the change and reopen Ollama.
5. Return to OpusCode and test the connection again.

Only add the OpusCode site origin, not a wildcard. Other local model servers have their own CORS settings; configure them to allow the same Pages origin. See the [Ollama CORS documentation](https://docs.ollama.com/faq#how-can-i-allow-additional-web-origins-to-access-ollama).

## Windows desktop app

1. Download the Windows executable from the repository's latest successful **Build OpusCode for Windows** workflow.
2. Open it.
3. Configure the local model URL and model name.
4. Open a project directory and use Ask, Plan, or Build.

The Windows workflow tests the project, extracts the readable Python source from the launcher, packages that source directly with PyInstaller, and uploads `OpusCode.exe` as a workflow artifact. This direct-source packaging avoids PyInstaller missing dependencies inside dynamically executed compressed code.

To build the EXE yourself on Windows, run `build_windows_exe.bat`. Python 3.10+ is required.

## Hugging Face model discovery

Use **Find HF models** in the web app to search the public Hub catalogue and open a model's page. Check the licence, size, format, hardware needs, and local-runtime support before downloading. The app does not use Hugging Face Inference Providers.

## Safety and privacy

- No hosted inference API keys or cloud AI requests are built into this version.
- Project context excludes `.env*`, common credential filenames, private-key/certificate extensions, hidden directories, caches, and build output.
- Model-generated paths are validated against traversal and sensitive paths.
- Changes are previews until the user explicitly approves them.
- Existing files are backed up before replacement or deletion.
- Suggested terminal commands are never executed automatically.
- Review diffs and keep a backup of important work before approving changes.

## Project structure

```text
OpusCode/
├── .github/workflows/
│   ├── build-windows.yml
│   └── deploy-pages.yml
├── site/
│   ├── index.html
│   ├── styles.css
│   ├── app.js
│   └── favicon.svg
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
