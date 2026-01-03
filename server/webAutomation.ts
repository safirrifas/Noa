import puppeteer, { Browser, Page } from "puppeteer";

export interface WebAction {
  type: "navigate" | "click" | "type" | "select" | "wait" | "screenshot" | "extract";
  selector?: string;
  value?: string;
  timeout?: number;
}

export interface AutomationResult {
  success: boolean;
  data?: any;
  screenshots?: string[]; // Base64 encoded
  error?: string;
}

/**
 * Ejecuta una secuencia de acciones automatizadas en un navegador
 */
export class WebAutomationEngine {
  private browser: Browser | null = null;
  private page: Page | null = null;

  /**
   * Inicializa el navegador
   */
  async init(): Promise<void> {
    this.browser = await puppeteer.launch({
      headless: true,
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--disable-accelerated-2d-canvas",
        "--no-first-run",
        "--no-zygote",
        "--disable-gpu",
      ],
    });
    this.page = await this.browser.newPage();
    await this.page.setViewport({ width: 1920, height: 1080 });
  }

  /**
   * Ejecuta una secuencia de acciones
   */
  async execute(url: string, actions: WebAction[]): Promise<AutomationResult> {
    try {
      if (!this.page) {
        await this.init();
      }

      const screenshots: string[] = [];
      const extractedData: Record<string, any> = {};

      // Navigate to initial URL
      await this.page!.goto(url, { waitUntil: "networkidle2", timeout: 30000 });

      // Execute each action
      for (const action of actions) {
        await this.executeAction(action, screenshots, extractedData);
      }

      return {
        success: true,
        data: extractedData,
        screenshots,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Ejecuta una acción individual
   */
  private async executeAction(
    action: WebAction,
    screenshots: string[],
    extractedData: Record<string, any>
  ): Promise<void> {
    if (!this.page) {
      throw new Error("Browser not initialized");
    }

    const timeout = action.timeout || 5000;

    switch (action.type) {
      case "navigate":
        if (!action.value) throw new Error("Navigate action requires a URL");
        await this.page.goto(action.value, { waitUntil: "networkidle2", timeout });
        break;

      case "click":
        if (!action.selector) throw new Error("Click action requires a selector");
        await this.page.waitForSelector(action.selector, { timeout });
        await this.page.click(action.selector);
        break;

      case "type":
        if (!action.selector || !action.value) {
          throw new Error("Type action requires selector and value");
        }
        await this.page.waitForSelector(action.selector, { timeout });
        await this.page.type(action.selector, action.value);
        break;

      case "select":
        if (!action.selector || !action.value) {
          throw new Error("Select action requires selector and value");
        }
        await this.page.waitForSelector(action.selector, { timeout });
        await this.page.select(action.selector, action.value);
        break;

      case "wait":
        if (action.selector) {
          await this.page.waitForSelector(action.selector, { timeout });
        } else {
          await new Promise(resolve => setTimeout(resolve, action.value ? parseInt(action.value) : 1000));
        }
        break;

      case "screenshot":
        const screenshot = await this.page.screenshot({ encoding: "base64" });
        screenshots.push(screenshot as string);
        break;

      case "extract":
        if (!action.selector) throw new Error("Extract action requires a selector");
        const key = action.value || "extracted";
        const elements = await this.page.$$(action.selector);
        const texts = await Promise.all(
          elements.map(async (el) => {
            const text = await el.evaluate((node) => node.textContent);
            return text?.trim();
          })
        );
        extractedData[key] = texts.length === 1 ? texts[0] : texts;
        break;

      default:
        throw new Error(`Unknown action type: ${action.type}`);
    }
  }

  /**
   * Login automatizado en WordPress
   */
  async loginWordPress(url: string, username: string, password: string): Promise<AutomationResult> {
    const loginUrl = url.replace(/\/$/, "") + "/wp-login.php";
    const actions: WebAction[] = [
      { type: "navigate", value: loginUrl },
      { type: "type", selector: "#user_login", value: username },
      { type: "type", selector: "#user_pass", value: password },
      { type: "click", selector: "#wp-submit" },
      { type: "wait", timeout: 3000 },
      { type: "screenshot" },
    ];

    return this.execute(loginUrl, actions);
  }

  /**
   * Login automatizado en PrestaShop
   */
  async loginPrestaShop(url: string, email: string, password: string): Promise<AutomationResult> {
    const adminUrl = url.replace(/\/$/, "") + "/admin";
    const actions: WebAction[] = [
      { type: "navigate", value: adminUrl },
      { type: "type", selector: "#email", value: email },
      { type: "type", selector: "#passwd", value: password },
      { type: "click", selector: "#submit_login" },
      { type: "wait", timeout: 3000 },
      { type: "screenshot" },
    ];

    return this.execute(adminUrl, actions);
  }

  /**
   * Extrae información de un panel de administración
   */
  async extractDashboardInfo(url: string, selectors: Record<string, string>): Promise<AutomationResult> {
    const actions: WebAction[] = [
      { type: "navigate", value: url },
      { type: "wait", timeout: 2000 },
    ];

    // Add extraction actions for each selector
    for (const [key, selector] of Object.entries(selectors)) {
      actions.push({ type: "extract", selector, value: key });
    }

    actions.push({ type: "screenshot" });

    return this.execute(url, actions);
  }

  /**
   * Cierra el navegador
   */
  async close(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
      this.page = null;
    }
  }
}

/**
 * Crea una instancia del motor de automatización y ejecuta acciones
 */
export async function runWebAutomation(
  url: string,
  actions: WebAction[]
): Promise<AutomationResult> {
  const engine = new WebAutomationEngine();
  try {
    const result = await engine.execute(url, actions);
    return result;
  } finally {
    await engine.close();
  }
}
