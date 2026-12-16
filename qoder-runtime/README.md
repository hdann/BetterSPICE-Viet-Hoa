# BetterSPICE Qoder host

Private local Windows x64 integration using the official `@qoder-ai/qoder-agent-sdk` package, pinned by package-lock.json. SDK and worker files retain their vendor licenses; this folder does not grant public redistribution rights.

Prepare from the repository root with `scripts/prepare-qoder-runtime.ps1`. The script verifies the installed Node executable against the official Node release checksum, retains its license, installs the SDK and checks the Windows worker artifact. Tauri packages this folder as `qoder-runtime/`.

Rust sends a bounded JSON request through stdin and receives one JSON response through stdout. Tokens never enter argv, application logs or circuit files. Windows Credential Manager stores the user's PAT. The child uses its own application data directory and has a request timeout.

The SDK receives no built-in tools, skills, settings sources, plugins or MCP servers. Editor proposals are checked and applied by the frontend with user confirmation. No circuit validation or simulation results are automatically fed back to the model.

Checks: `node --test qoder-runtime/policy.test.mjs`, UI parser/prompt tests, `cargo check -p betterspice`, plus a real SDK worker startup/shutdown without authentication. A live model reply requires a valid user PAT and available Qoder quota.
