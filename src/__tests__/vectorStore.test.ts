import { LocalVectorStore } from '../services/vectorStore';
import { Chunk } from '../types';
import { normalize } from '../utils';

describe('LocalVectorStore', () => {
  let vectorStore: LocalVectorStore;
  const testFilePath = 'test-vectors.json';

  beforeEach(async () => {
    vectorStore = new LocalVectorStore(testFilePath);
    await vectorStore.initialize();
  });

  afterEach(async () => {
    await vectorStore.clear();
  });

  describe('search', () => {
    it('should return empty array when no vectors are stored', async () => {
      const queryVector = normalize([1, 0, 0]);
      const results = await vectorStore.search(queryVector, 5);
      expect(results).toEqual([]);
    });

    it('should rank vectors by cosine similarity', async () => {
      const chunks: Chunk[] = [
        {
          id: 'chunk1',
          text: 'This is about technology',
          metadata: { category: 'tech' },
          vector: normalize([1, 0, 0])
        },
        {
          id: 'chunk2',
          text: 'This is about sports',
          metadata: { category: 'sports' },
          vector: normalize([0, 1, 0])
        },
        {
          id: 'chunk3',
          text: 'This is about technology too',
          metadata: { category: 'tech' },
          vector: normalize([0.9, 0.1, 0])
        }
      ];

      await vectorStore.addChunks(chunks);

      const queryVector = normalize([1, 0, 0]);
      const results = await vectorStore.search(queryVector, 3);

      expect(results.length).toBe(3);
      expect(results[0].id).toBe('chunk1');
      expect(results[0].score).toBeGreaterThan(results[1].score);
      expect(results[1].score).toBeGreaterThan(results[2].score);
    });

    it('should respect topK parameter', async () => {
      const chunks: Chunk[] = [
        {
          id: 'chunk1',
          text: 'First chunk',
          metadata: {},
          vector: normalize([1, 0, 0])
        },
        {
          id: 'chunk2',
          text: 'Second chunk',
          metadata: {},
          vector: normalize([0.8, 0.2, 0])
        },
        {
          id: 'chunk3',
          text: 'Third chunk',
          metadata: {},
          vector: normalize([0.6, 0.4, 0])
        }
      ];

      await vectorStore.addChunks(chunks);

      const queryVector = normalize([1, 0, 0]);
      const results = await vectorStore.search(queryVector, 2);

      expect(results.length).toBe(2);
      expect(results[0].id).toBe('chunk1');
      expect(results[1].id).toBe('chunk2');
    });

    it('should return citations with correct structure', async () => {
      const chunks: Chunk[] = [
        {
          id: 'test-chunk',
          text: 'This is a test chunk',
          metadata: { source: 'test' },
          vector: normalize([1, 0, 0])
        }
      ];

      await vectorStore.addChunks(chunks);

      const queryVector = normalize([1, 0, 0]);
      const results = await vectorStore.search(queryVector, 1);

      expect(results[0]).toHaveProperty('id', 'test-chunk');
      expect(results[0]).toHaveProperty('score');
      expect(results[0]).toHaveProperty('text', 'This is a test chunk');
      expect(typeof results[0].score).toBe('number');
      expect(results[0].score).toBeGreaterThan(0);
    });
  });

  describe('vector count', () => {
    it('should return correct vector count', () => {
      expect(vectorStore.getVectorCount()).toBe(0);
    });

    it('should update count after adding chunks', async () => {
      const chunks: Chunk[] = [
        {
          id: 'chunk1',
          text: 'First chunk',
          metadata: {},
          vector: normalize([1, 0, 0])
        },
        {
          id: 'chunk2',
          text: 'Second chunk',
          metadata: {},
          vector: normalize([0, 1, 0])
        }
      ];

      await vectorStore.addChunks(chunks);
      expect(vectorStore.getVectorCount()).toBe(2);
    });
  });
});
