import request from "supertest";
import express from "express";
import { ServiceFactory } from "../services";
import { createRoutes } from "../routes";
import { errorHandler } from "../middleware/errorHandler";
import { MockEmbeddings } from "../services/embeddings";
import { MockLLM } from "../services/llm";

jest.mock("@xenova/transformers", () => ({
  pipeline: jest.fn().mockResolvedValue({
    data: new Float32Array([0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0]),
  }),
}));

describe("Integration Tests", () => {
  let app: express.Application;
  let serviceFactory: ServiceFactory;

  beforeAll(async () => {
    serviceFactory = new ServiceFactory();

    serviceFactory.embeddings = new MockEmbeddings();
    serviceFactory.llm = new MockLLM();

    await serviceFactory.initialize();

    app = express();
    app.use(express.json());
    app.use("/", createRoutes(serviceFactory));
    app.use(errorHandler);
  });

  beforeEach(async () => {
    await serviceFactory.getVectorStore().clear();
  });

  describe("POST /ingest", () => {
    it("should ingest documents and return counts", async () => {
      const documents = [
        {
          id: "doc1",
          text: "Armenia is a mountainous country in the South Caucasus region.",
          metadata: { source: "test" },
        },
        {
          id: "doc2",
          text: "Yerevan is the capital city of Armenia.",
          metadata: { source: "test" },
        },
      ];

      const response = await request(app)
        .post("/ingest")
        .send({ documents })
        .expect(200);

      expect(response.body).toHaveProperty("documentsReceived", 2);
      expect(response.body).toHaveProperty("chunksSaved");
      expect(response.body).toHaveProperty("processingTimeMs");
      expect(response.body.chunksSaved).toBeGreaterThan(0);
      expect(response.body.processingTimeMs).toBeGreaterThan(0);
    });

    it("should validate request body", async () => {
      const invalidRequest = {
        documents: [
          {
            id: "doc1",
            text: "",
            metadata: { source: "test" },
          },
        ],
      };

      const response = await request(app)
        .post("/ingest")
        .send(invalidRequest)
        .expect(400);

      expect(response.body).toHaveProperty("error");
      expect(response.body).toHaveProperty("details");
    });
  });

  describe("POST /ask", () => {
    beforeEach(async () => {
      const documents = [
        {
          id: "armenia-info",
          text: "Armenia is a mountainous country in the South Caucasus region. It is known for its rich cultural heritage and ancient history.",
          metadata: { source: "test" },
        },
      ];

      const chunks = documents.map((doc) => ({
        id: doc.id,
        text: doc.text,
        metadata: doc.metadata,
      }));

      const embeddings = serviceFactory.getEmbeddings();
      const vectors = await embeddings.embed(chunks.map((chunk) => chunk.text));

      const chunksWithVectors = chunks.map((chunk, index) => ({
        ...chunk,
        vector: vectors[index],
      }));

      await serviceFactory.getVectorStore().addChunks(chunksWithVectors);
    });

    it("should stream response with tokens and citations", (done) => {
      const query = "What is Armenia known for?";

      request(app)
        .post("/ask")
        .send({ query, topK: 3, maxTokens: 100 })
        .expect(200)
        .expect("Content-Type", "text/event-stream")
        .end((err, res) => {
          if (err) return done(err);

          const events = res.text
            .split("\n\n")
            .filter((line) => line.startsWith("data: "));

          expect(events.length).toBeGreaterThan(0);

          const tokenEvents = events
            .map((event) => JSON.parse(event.replace("data: ", "")))
            .filter((event) => event.type === "token");

          expect(tokenEvents.length).toBeGreaterThan(0);

          const finalEvent = events
            .map((event) => JSON.parse(event.replace("data: ", "")))
            .find((event) => event.type === "final");

          expect(finalEvent).toBeDefined();
          expect(finalEvent).toHaveProperty("citations");
          expect(Array.isArray(finalEvent.citations)).toBe(true);

          done();
        });
    });

    it("should handle queries with no relevant context", (done) => {
      const query = "What is the weather like on Mars?";

      request(app)
        .post("/ask")
        .send({ query, topK: 3 })
        .expect(200)
        .expect("Content-Type", "text/event-stream")
        .end((err, res) => {
          if (err) return done(err);

          const events = res.text
            .split("\n\n")
            .filter((line) => line.startsWith("data: "));
          const finalEvent = events
            .map((event) => JSON.parse(event.replace("data: ", "")))
            .find((event) => event.type === "final");

          expect(finalEvent).toBeDefined();
          expect(Array.isArray(finalEvent.citations)).toBe(true);

          done();
        });
    }, 10000);
  });

  describe("GET /health", () => {
    it("should return system status", async () => {
      const response = await request(app).get("/health").expect(200);

      expect(response.body).toHaveProperty("status", "ok");
      expect(response.body).toHaveProperty("vectorCount");
      expect(response.body).toHaveProperty("modelInfo");
      expect(response.body.modelInfo).toHaveProperty("embeddingModel");
      expect(response.body.modelInfo).toHaveProperty("llmModel");
    });
  });

  describe("Complete workflow", () => {
    it("should handle ingest → ask → stream workflow", async () => {
      const documents = [
        {
          id: "armenia-culture",
          text: "Armenian culture is rich and diverse, with strong traditions in music, dance, literature, and art. The Armenian language has its own unique alphabet created by Mesrop Mashtots.",
          metadata: { source: "culture" },
        },
      ];

      await request(app).post("/ingest").send({ documents }).expect(200);

      const healthResponse = await request(app).get("/health").expect(200);

      expect(healthResponse.body.vectorCount).toBeGreaterThan(0);

      return new Promise<void>((resolve, reject) => {
        request(app)
          .post("/ask")
          .send({ query: "What is Armenian culture known for?", topK: 2 })
          .expect(200)
          .expect("Content-Type", "text/event-stream")
          .end((err, res) => {
            if (err) return reject(err);

            const events = res.text
              .split("\n\n")
              .filter((line) => line.startsWith("data: "));
            const finalEvent = events
              .map((event) => JSON.parse(event.replace("data: ", "")))
              .find((event) => event.type === "final");

            expect(finalEvent).toBeDefined();
            expect(finalEvent.citations.length).toBeGreaterThan(0);
            expect(typeof finalEvent.citations[0].score).toBe("number");

            resolve();
          });
      });
    }, 15000);
  });
});
