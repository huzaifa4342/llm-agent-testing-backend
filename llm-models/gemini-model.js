import { GoogleGenAI } from "@google/genai";

export class GeminiModel {
  model = undefined;
  constructor() {
    const aiModel = new GoogleGenAI({
      apiKey: "AIzaSyBX4ZPG7MTd8_LEC3BLvjkEL0gDT6SoJ50",
    });
    this.model = aiModel
  }

  async generate(input) {
    if (!this.model) {
      return "Model is not initialized.";
    }

    const response = await this.model.models.generateContent({
      model: "gemini-2.5-flash",
      contents: input,
    });

    console.log(response.text);
    return response.text;
  }
}
