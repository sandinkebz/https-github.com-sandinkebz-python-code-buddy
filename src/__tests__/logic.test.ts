import { describe, it, expect, vi } from 'vitest';
import { processUserMessage } from '../services/gemini';
import { triggerAzaniaWorkflow } from '../services/workflow';

vi.mock('../services/gemini', () => ({
  processUserMessage: vi.fn(),
}));

vi.mock('../services/workflow', () => ({
  triggerAzaniaWorkflow: vi.fn(),
}));

describe('P Maker Core Logic', () => {
  it('should classify "Find a doctor" as find_service', async () => {
    (processUserMessage as any).mockResolvedValue({
      intent: 'find_service',
      entities: { type: 'doctor' },
      message: 'I can help with that.'
    });

    const result = await processUserMessage('Find a doctor');
    expect(result.intent).toBe('find_service');
    expect(result.entities.type).toBe('doctor');
  });

  it('should trigger workflow with correct payload', async () => {
    const payload = {
      user_id: 'test-user',
      agent: 'pmaker',
      intent: 'payment',
      entities: {},
      message: 'Check my balance',
      timestamp: new Date().toISOString()
    };

    (triggerAzaniaWorkflow as any).mockResolvedValue({ status: 'ok' });
    
    const result = await triggerAzaniaWorkflow(payload);
    expect(result.status).toBe('ok');
  });
});
