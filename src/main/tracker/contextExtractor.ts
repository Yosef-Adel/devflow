export interface BrowserContext {
  domain: string;
  path: string;
  isLocalhost: boolean;
  github?: GitHubContext;
  youtube?: YouTubeContext;
  stackoverflow?: StackOverflowContext;
}

export interface GitHubContext {
  owner: string;
  repo: string;
  section?: string;
  itemNumber?: string;
}

export interface YouTubeContext {
  videoTitle: string;
  videoId?: string;
}

export interface StackOverflowContext {
  question: string;
  questionId?: string;
}

export interface VSCodeContext {
  filename: string;
  project: string;
  fileType: string;
  language: string;
}

export interface TerminalContext {
  currentPath?: string;
  currentCommand?: string;
  project?: string;
}

export interface ExtractedContext {
  project?: string;
  filename?: string;
  fileType?: string;
  language?: string;
  domain?: string;
  browser?: BrowserContext;
  vscode?: VSCodeContext;
  terminal?: TerminalContext;
}

const BROWSER_APP_PATTERN =
  /\b(?:chrome|chromium|msedge|edge|firefox|brave|opera|vivaldi|safari|arc|zen|librewolf|waterfox|floorp|thorium|yandex)\b/i;

// Browser name suffix appended to window titles on Windows/Linux, e.g.
// "Page - Google Chrome", "Page — Mozilla Firefox", "Page - Personal - Microsoft Edge"
const BROWSER_TITLE_SUFFIX =
  /\s[-\u2013\u2014]\s[^-\u2013\u2014]*\b(?:Chrome|Chromium|Edge|Firefox|Brave|Opera|Vivaldi|Safari|Arc|Zen|LibreWolf|Waterfox|Floorp|Thorium|Yandex)\b[^-\u2013\u2014]*$/i;

const TRAILING_SEGMENT = /\s[-\u2013\u2014]\s[^-\u2013\u2014]+$/;
const MORE_PAGES_SUFFIX = /\s+and \d+ more pages?$/i;

// Well-known sites identified by how they name their pages in the window title.
// Checked against the title after the browser suffix has been removed.
const SITE_TITLE_PATTERNS: Array<[RegExp, string]> = [
  [/[-\u2013\u2014·|]\s*YouTube$|^YouTube$/i, "youtube.com"],
  [/·\s*GitHub$|^GitHub$|[-\u2013\u2014|]\s*GitHub$/i, "github.com"],
  [/[-\u2013\u2014|]\s*Stack Overflow$/i, "stackoverflow.com"],
  [/[-\u2013\u2014|]\s*Google Search$/i, "google.com"],
  [/[-\u2013\u2014|]\s*Gmail$/i, "mail.google.com"],
  [/[-\u2013\u2014|]\s*Google Docs$/i, "docs.google.com"],
  [/[-\u2013\u2014|]\s*Google Sheets$/i, "docs.google.com"],
  [/[-\u2013\u2014|]\s*Google Slides$/i, "docs.google.com"],
  [/[-\u2013\u2014|]\s*Google Drive$/i, "drive.google.com"],
  [/Google Calendar\b/i, "calendar.google.com"],
  [/Google Meet$|^Meet\s[-\u2013\u2014]/i, "meet.google.com"],
  [/[-\u2013\u2014|]\s*Outlook$|^Outlook$/i, "outlook.com"],
  [/:\s*r\/\w+$|[-\u2013\u2014|]\s*Reddit$|^Reddit\b/i, "reddit.com"],
  [/\/\s*X$/, "x.com"],
  [/\/\s*Twitter$/i, "twitter.com"],
  [/\|\s*LinkedIn$|^LinkedIn$|^\(\d+\)\s*LinkedIn$/i, "linkedin.com"],
  [/^(?:\(\d+\)\s*)?Facebook$|\|\s*Facebook$/i, "facebook.com"],
  [/^Instagram$|•\s*Instagram\b/i, "instagram.com"],
  [/^WhatsApp$|[-\u2013\u2014|]\s*WhatsApp$/i, "web.whatsapp.com"],
  [/[-\u2013\u2014|]\s*Netflix$|^Netflix$/i, "netflix.com"],
  [/[-\u2013\u2014|]\s*Twitch$|^Twitch$/i, "twitch.tv"],
  [/[-\u2013\u2014|]\s*Spotify$|^Spotify\b/i, "open.spotify.com"],
  [/[-\u2013\u2014|]\s*Discord$|^Discord\b/i, "discord.com"],
  [/[-\u2013\u2014|]\s*Slack$/i, "app.slack.com"],
  [/[-\u2013\u2014|]\s*Notion$/i, "notion.so"],
  [/[-\u2013\u2014|]\s*Figma$/i, "figma.com"],
  [/[-\u2013\u2014|]\s*Jira$/i, "atlassian.net"],
  [/[-\u2013\u2014|]\s*Confluence$/i, "atlassian.net"],
  [/[-\u2013\u2014|]\s*Medium$|\|\s*by .+\|\s*Medium$/i, "medium.com"],
  [/[-\u2013\u2014|]\s*Wikipedia$/i, "wikipedia.org"],
  [/\|\s*MDN( Web Docs)?$|[-\u2013\u2014]\s*MDN Web Docs$/i, "developer.mozilla.org"],
  [/[-\u2013\u2014|]\s*npm$/i, "npmjs.com"],
  [/[-\u2013\u2014|]\s*DEV Community$/i, "dev.to"],
  [/\|\s*Hacker News$|^Hacker News$/i, "news.ycombinator.com"],
  [/^ChatGPT$|[-\u2013\u2014|]\s*ChatGPT$/i, "chatgpt.com"],
  [/[-\u2013\u2014|]\s*Claude$|^Claude$/i, "claude.ai"],
  [/[-\u2013\u2014|]\s*Gemini$|^Gemini$/i, "gemini.google.com"],
  [/[-\u2013\u2014|]\s*Vercel$/i, "vercel.com"],
  [/[-\u2013\u2014|]\s*GitLab$/i, "gitlab.com"],
  [/[-\u2013\u2014|]\s*Bitbucket$/i, "bitbucket.org"],
  [/[-\u2013\u2014|]\s*Amazon\.com/i, "amazon.com"],
];

// Explicit host in the title, e.g. "localhost:3000", "127.0.0.1:8080" or "example.com/path".
// Restricted to common TLDs so filenames like "index.ts" are not treated as domains.
const HOST_IN_TITLE_PATTERN =
  /(?<![@\w.-])((?:localhost|127\.0\.0\.1|(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+(?:com|org|net|io|dev|app|ai|co|edu|gov|me|tv|xyz|info|biz|cloud|tech|site|online|page|uk|de|fr|eg))(?::\d+)?)(?=$|[\s/:)\]|,])/i;

class ContextExtractor {
  isBrowserApp(appName: string): boolean {
    return BROWSER_APP_PATTERN.test(appName);
  }

  /**
   * Infer the website domain from a browser window title. Used when the
   * active tab URL is unavailable (get-windows only provides `url` on macOS).
   */
  inferDomainFromTitle(appName: string, title: string): string | null {
    if (!title || !this.isBrowserApp(appName)) return null;

    const pageTitle = title
      .replace(/[\u200B-\u200D\uFEFF]/g, "")
      .replace(BROWSER_TITLE_SUFFIX, "")
      .replace(MORE_PAGES_SUFFIX, "")
      .trim();
    if (!pageTitle) return null;

    // Edge appends the profile name ("Page - Personal - Microsoft Edge"), so
    // also try with the last segment removed.
    const withoutProfile = pageTitle
      .replace(TRAILING_SEGMENT, "")
      .replace(MORE_PAGES_SUFFIX, "")
      .trim();
    const candidates =
      withoutProfile && withoutProfile !== pageTitle
        ? [pageTitle, withoutProfile]
        : [pageTitle];

    for (const candidate of candidates) {
      for (const [pattern, domain] of SITE_TITLE_PATTERNS) {
        if (pattern.test(candidate)) return domain;
      }
    }

    for (const candidate of candidates) {
      const hostMatch = candidate.match(HOST_IN_TITLE_PATTERN);
      if (hostMatch) {
        return hostMatch[1].toLowerCase().replace(/:\d+$/, "").replace(/^www\./, "");
      }
    }

    return null;
  }

  extractBrowserContext(url: string, title: string): BrowserContext | null {
    try {
      const parsedUrl = new URL(url);
      const domain = parsedUrl.hostname.replace("www.", "");

      const context: BrowserContext = {
        domain,
        path: parsedUrl.pathname,
        isLocalhost:
          domain === "localhost" || domain.startsWith("127.0.0.1"),
      };

      // Extract specific site contexts
      const github = this.extractGitHubContext(parsedUrl, title);
      if (github) context.github = github;

      const youtube = this.extractYouTubeContext(parsedUrl, title);
      if (youtube) context.youtube = youtube;

      const stackoverflow = this.extractStackOverflowContext(parsedUrl, title);
      if (stackoverflow) context.stackoverflow = stackoverflow;

      return context;
    } catch {
      return null;
    }
  }

  private extractGitHubContext(
    url: URL,
    _title: string,
  ): GitHubContext | null {
    if (!url.hostname.includes("github.com")) return null;

    const pathParts = url.pathname.split("/").filter(Boolean);

    if (pathParts.length < 2) return null;

    return {
      owner: pathParts[0],
      repo: pathParts[1],
      section: pathParts[2],
      itemNumber: pathParts[3],
    };
  }

  private extractYouTubeContext(
    url: URL,
    title: string,
  ): YouTubeContext | null {
    if (
      !url.hostname.includes("youtube.com") &&
      !url.hostname.includes("youtu.be")
    ) {
      return null;
    }

    return {
      videoTitle: title.replace(" - YouTube", ""),
      videoId: url.searchParams.get("v") || undefined,
    };
  }

  private extractStackOverflowContext(
    url: URL,
    title: string,
  ): StackOverflowContext | null {
    if (!url.hostname.includes("stackoverflow.com")) return null;

    const questionIdMatch = url.pathname.match(/\/questions\/(\d+)/);

    return {
      question: title.replace(" - Stack Overflow", ""),
      questionId: questionIdMatch?.[1],
    };
  }

  extractVSCodeContext(title: string): VSCodeContext | null {
    // Separator can be " - " (hyphen) or " — " (em dash, used on macOS)
    const sep = `\\s[-\u2014]\\s`;

    // Format: "filename.ext - projectname - Visual Studio Code"
    const match = title.match(new RegExp(`^(.+?)${sep}(.+?)${sep}(?:Visual Studio Code|Code)$`));

    if (match) {
      const [, filename, project] = match;
      const extension = filename.split(".").pop() || "";

      return {
        filename,
        project,
        fileType: extension,
        language: this.getLanguageFromExtension(extension),
      };
    }

    // Alternative format: "projectname - Visual Studio Code"
    const projectOnlyMatch = title.match(new RegExp(`^(.+?)${sep}(?:Visual Studio Code|Code)$`));
    if (projectOnlyMatch) {
      return {
        filename: "",
        project: projectOnlyMatch[1],
        fileType: "",
        language: "",
      };
    }

    // macOS: get-windows returns title without app name suffix
    // VS Code title format: "filename — project — status" or "filename — project"
    // The project is always the second segment (index 1)
    const parts = title.split(/\s[-\u2014]\s/);
    if (parts.length >= 2) {
      const project = parts[1];
      const filename = parts[0];
      const extension = filename.split(".").pop() || "";

      return {
        filename,
        project,
        fileType: extension,
        language: this.getLanguageFromExtension(extension),
      };
    }

    // Single segment: just the project name (e.g. "composable")
    if (title) {
      return {
        filename: "",
        project: title,
        fileType: "",
        language: "",
      };
    }

    return null;
  }

  private getLanguageFromExtension(ext: string): string {
    const extensionMap: Record<string, string> = {
      js: "JavaScript",
      ts: "TypeScript",
      jsx: "React",
      tsx: "React TypeScript",
      py: "Python",
      java: "Java",
      cpp: "C++",
      c: "C",
      go: "Go",
      rs: "Rust",
      rb: "Ruby",
      php: "PHP",
      html: "HTML",
      css: "CSS",
      scss: "SCSS",
      sass: "Sass",
      less: "Less",
      md: "Markdown",
      json: "JSON",
      yaml: "YAML",
      yml: "YAML",
      xml: "XML",
      sql: "SQL",
      sh: "Shell",
      bash: "Bash",
      zsh: "Zsh",
      swift: "Swift",
      kt: "Kotlin",
      dart: "Dart",
      vue: "Vue",
      svelte: "Svelte",
    };

    return extensionMap[ext.toLowerCase()] || ext.toUpperCase();
  }

  extractTerminalContext(title: string): TerminalContext | null {
    // Try to extract current directory
    const pathMatch = title.match(/(?:~|\/)[^\s:]+/);
    const currentPath = pathMatch?.[0];

    // Try to extract current command
    const commandMatch = title.match(/:\s*([^\s]+)/);
    const currentCommand = commandMatch?.[1];

    return {
      currentPath,
      currentCommand,
      project: this.extractProjectFromPath(currentPath),
    };
  }

  private extractProjectFromPath(path?: string): string | undefined {
    if (!path) return undefined;

    // Extract project name from paths like ~/projects/my-project
    const projectMatch = path.match(/(?:projects|repos|dev|code)\/([^/]+)/i);
    if (projectMatch) return projectMatch[1];

    // Fallback: get last directory name
    const parts = path.split("/").filter(Boolean);
    return parts[parts.length - 1];
  }

  extract(appName: string, title: string, url?: string | null): ExtractedContext {
    const context: ExtractedContext = {};

    // VS Code
    if (
      appName === "Code" ||
      appName === "Visual Studio Code" ||
      appName.includes("VS Code")
    ) {
      const vscode = this.extractVSCodeContext(title);
      if (vscode) {
        context.vscode = vscode;
        context.project = vscode.project;
        context.filename = vscode.filename;
        context.fileType = vscode.fileType;
        context.language = vscode.language;
      }
    }

    // Terminal
    if (
      appName === "Terminal" ||
      appName === "iTerm2" ||
      appName === "Warp" ||
      appName === "Hyper" ||
      appName === "Alacritty" ||
      appName === "kitty"
    ) {
      const terminal = this.extractTerminalContext(title);
      if (terminal) {
        context.terminal = terminal;
        context.project = terminal.project;
      }
    }

    // Browser
    if (url) {
      const browser = this.extractBrowserContext(url, title);
      if (browser) {
        context.browser = browser;
        context.domain = browser.domain;
        if (browser.github) {
          context.project = `${browser.github.owner}/${browser.github.repo}`;
        }
      }
    } else {
      // No tab URL available (Windows/Linux, or unsupported browser on macOS)
      const domain = this.inferDomainFromTitle(appName, title);
      if (domain) {
        context.domain = domain;
        context.browser = {
          domain,
          path: "",
          isLocalhost: domain === "localhost" || domain.startsWith("127.0.0.1"),
        };
      }
    }

    return context;
  }
}

export default ContextExtractor;
