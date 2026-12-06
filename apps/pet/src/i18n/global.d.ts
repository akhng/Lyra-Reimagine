import type en from "../../messages/en.json";

// Message keys are type-checked against the English file (ADR 0015).
declare module "next-intl" {
  interface AppConfig {
    Messages: typeof en;
  }
}
