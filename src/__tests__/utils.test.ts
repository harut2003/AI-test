import { chunkText, createChunks, normalize, cosine } from '../utils';
import { Document } from '../types';

describe('Utils', () => {
  describe('chunkText', () => {
    it('should return the original text if it is shorter than maxTokens', () => {
      const text = 'This is a short text.';
      const chunks = chunkText(text, 10);
      expect(chunks).toEqual([text]);
    });

    it('should split long text into chunks with overlap', () => {
      const text = 'This is a very long text that needs to be split into multiple chunks because it exceeds the maximum token limit.';
      const chunks = chunkText(text, 5, 2);
      
      expect(chunks.length).toBeGreaterThan(1);
      expect(chunks[0].split(' ').length).toBeLessThanOrEqual(5);
      
      const words1 = chunks[0].split(' ');
      const words2 = chunks[1].split(' ');
      const overlap = words1.slice(-2).join(' ');
      expect(words2.slice(0, 2).join(' ')).toBe(overlap);
    });

    it('should handle empty text', () => {
      const chunks = chunkText('', 10);
      expect(chunks).toEqual(['']);
    });
  });

  describe('createChunks', () => {
    it('should create chunks from documents', () => {
      const documents: Document[] = [
        {
          id: 'doc1',
          text: 'This is the first document with some content.',
          metadata: { source: 'test' }
        },
        {
          id: 'doc2',
          text: 'This is the second document.',
          metadata: { source: 'test2' }
        }
      ];

      const chunks = createChunks(documents);
      
      expect(chunks.length).toBeGreaterThan(0);
      expect(chunks[0].id).toMatch(/^doc1#chunk\d+$/);
      expect(chunks[0].metadata).toEqual({ source: 'test' });
      expect(chunks[0].vector).toEqual([]);
    });
  });

  describe('normalize', () => {
    it('should normalize a vector to unit length', () => {
      const vector = [3, 4, 0];
      const normalized = normalize(vector);
      
      const magnitude = Math.sqrt(normalized.reduce((sum, x) => sum + x * x, 0));
      expect(magnitude).toBeCloseTo(1, 5);
    });

    it('should handle zero vector', () => {
      const vector = [0, 0, 0];
      const normalized = normalize(vector);
      expect(normalized).toEqual([0, 0, 0]);
    });
  });

  describe('cosine', () => {
    it('should compute cosine similarity between normalized vectors', () => {
      const a = normalize([1, 2, 3]);
      const b = normalize([1, 2, 3]);
      
      const similarity = cosine(a, b);
      expect(similarity).toBeCloseTo(1, 5);
    });

    it('should return 0 for orthogonal vectors', () => {
      const a = normalize([1, 0, 0]);
      const b = normalize([0, 1, 0]);
      
      const similarity = cosine(a, b);
      expect(similarity).toBeCloseTo(0, 5);
    });

    it('should return -1 for opposite vectors', () => {
      const a = normalize([1, 0, 0]);
      const b = normalize([-1, 0, 0]);
      
      const similarity = cosine(a, b);
      expect(similarity).toBeCloseTo(-1, 5);
    });
  });
});
