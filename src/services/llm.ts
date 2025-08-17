import { LLM } from '../types';

export class MockLLM implements LLM {
  async *stream(prompt: string, opts?: { maxTokens?: number }): AsyncIterable<string> {
    const maxTokens = opts?.maxTokens || 200;
    
    const contextMatch = prompt.match(/Context:\s*([\s\S]*?)(?=\n\nQuestion:|$)/);
    const questionMatch = prompt.match(/Question:\s*(.*?)(?=\n\nAnswer:|$)/);
    
    const context = contextMatch?.[1]?.trim() || '';
    const question = questionMatch?.[1]?.trim() || '';
    
    let response = `Based on the provided context, I can answer your question about "${question}". `;
    
    if (context) {
      response += `The relevant information shows that ${context.split('.')[0]}. `;
      response += `This demonstrates the key points related to your query. `;
    } else {
      response += `I don't have specific context to reference, but I can provide general information. `;
    }
    
    response += `The answer addresses your question comprehensively.`;
    
    const tokens = response.split(' ');
    const maxResponseTokens = Math.min(tokens.length, maxTokens);
    
    for (let i = 0; i < maxResponseTokens; i++) {
      yield tokens[i] + (i < maxResponseTokens - 1 ? ' ' : '');
      
      await new Promise(resolve => setTimeout(resolve, 50));
    }
  }
}

export class OpenAILLM implements LLM {
  private apiKey: string;
  private model: string;

  constructor(apiKey: string, model: string = 'gpt-3.5-turbo') {
    this.apiKey = apiKey;
    this.model = model;
  }

  async *stream(prompt: string, opts?: { maxTokens?: number }): AsyncIterable<string> {
    const maxTokens = opts?.maxTokens || 200;
    console.log({prompt});
    
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: this.model,
          messages: [{ role: 'user', content: prompt }],
          max_tokens: maxTokens,
          stream: true,
        }),
      });

      if (!response.ok) {
        throw new Error(`OpenAI API error: ${response.statusText}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('No response body');
      }

      const decoder = new TextDecoder();
      
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');
        
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') return;
            
            try {
              const parsed = JSON.parse(data);
              const content = parsed.choices?.[0]?.delta?.content;
              if (content) {
                yield content;
              }
            } catch (e) {
            }
          }
        }
      }
    } catch (error) {
      console.error('OpenAI API error:', error);
      const mockLLM = new MockLLM();
      yield* mockLLM.stream(prompt, opts);
    }
  }
}
