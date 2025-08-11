import "axios";

declare module "axios" {
  export interface AxiosRequestConfig {
    priority?: "high" | "normal";
  }
}
