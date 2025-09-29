import { OllamaEmbeddings } from "@langchain/ollama";

export class OllamaEmbeddingModel {
  embeddingModel = undefined;
  constructor() {
    const embeddingModel = new OllamaEmbeddings({
      model: "nomic-embed-text:latest",
    });
    this.embeddingModel = embeddingModel;
  }

  async getEmbeddings(sentence) {
    const embedding = await this.embeddingModel.embedQuery(sentence);
    return embedding
  }
}
