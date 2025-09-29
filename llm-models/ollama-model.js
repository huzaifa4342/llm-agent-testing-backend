import { Ollama } from "@langchain/ollama";

export class OllamaModel {
  model = undefined;
  constructor() {
    const model = new Ollama({
      model: "llama3.2:latest",
      format: "json",
    });
    this.model = model;
  }

  async generate(input) {
    if (!this.model) {
      return "Model is not initialized.";
    }
    const completion = await this.model.invoke(input);
    return JSON.parse(completion)
  }
}
