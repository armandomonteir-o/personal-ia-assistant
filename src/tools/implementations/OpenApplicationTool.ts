import { exec } from "child_process";
import { promisify } from "util";
import { ITool, ToolDefinition, ToolResult } from "../../core/interfaces/ITool";

// Promisify exec for async/await usage
const execAsync = promisify(exec);

/**
 * Supported applications
 */
type SupportedApp = "vscode" | "chrome" | "calculator";

/**
 * Platform-specific commands for opening applications
 */
interface PlatformCommands {
  linux: string;
  darwin: string; // macOS
  win32: string;
}

/**
 * Tool for opening desktop applications.
 *
 * Cross-platform support:
 * - Linux: Uses native commands (code, google-chrome, gnome-calculator)
 * - macOS: Uses `open -a "Application Name"`
 * - Windows: Uses `start` command
 *
 * Design decisions:
 * - Uses child_process.exec (zero external deps)
 * - Validates app names against enum (prevents arbitrary command execution)
 * - Returns user-friendly messages (AI sees these)
 * - Async execution (non-blocking)
 *
 * Security:
 * - Only allows predefined apps (no arbitrary commands)
 * - Input validated against enum in schema
 * - No shell injection risk (commands are hardcoded)
 */
export class OpenApplicationTool implements ITool {
  /**
   * Command mappings per platform
   * If a command fails, it means the app is not installed
   */
  private readonly appCommands: Record<SupportedApp, PlatformCommands> = {
    vscode: {
      linux: "code",
      darwin: 'open -a "Visual Studio Code"',
      win32: "code",
    },
    chrome: {
      linux: "google-chrome || chromium-browser || chromium", // Try alternatives
      darwin: 'open -a "Google Chrome"',
      win32: 'start chrome',
    },
    calculator: {
      linux: "gnome-calculator || kcalc || xcalc", // Try alternatives
      darwin: 'open -a "Calculator"',
      win32: "calc",
    },
  };

  getDefinition(): ToolDefinition {
    return {
      name: "open_application",
      description:
        "Opens a desktop application on the user's computer. " +
        "Supports VS Code, Google Chrome, and Calculator. " +
        "Use this when the user asks to open, launch, or start an application.",
      input_schema: {
        type: "object",
        properties: {
          appName: {
            type: "string",
            enum: ["vscode", "chrome", "calculator"],
            description: "The application to open",
          },
        },
        required: ["appName"],
      },
    };
  }

  async execute(args: Record<string, any>): Promise<ToolResult> {
    const appName = args.appName as SupportedApp;

    // Validate app name (should be validated by AI, but double-check)
    if (!this.appCommands[appName]) {
      return {
        success: false,
        message: `Unknown application: ${appName}. Supported apps: vscode, chrome, calculator`,
      };
    }

    // Get current platform
    const platform = process.platform as keyof PlatformCommands;

    // Check if platform is supported
    if (!["linux", "darwin", "win32"].includes(platform)) {
      return {
        success: false,
        message: `Unsupported platform: ${platform}`,
      };
    }

    // Get command for this platform
    const command = this.appCommands[appName][platform];

    try {
      // Execute command
      // exec runs in shell by default, supporting command chaining with ||
      await execAsync(command);

      // Map app names to friendly names
      const friendlyNames: Record<SupportedApp, string> = {
        vscode: "Visual Studio Code",
        chrome: "Google Chrome",
        calculator: "Calculator",
      };

      return {
        success: true,
        message: `✓ ${friendlyNames[appName]} opened successfully`,
        data: {
          appName,
          platform,
          command,
        },
      };
    } catch (error: any) {
      // Command failed - app likely not installed
      return {
        success: false,
        message: `✗ Failed to open ${appName}: ${error.message}. Is it installed on your system?`,
        data: {
          appName,
          platform,
          command,
          error: error.message,
        },
      };
    }
  }
}
