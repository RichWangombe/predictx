import axios from 'axios';

type SponsorResult =
  | { ok: true; tx: { to: `0x${string}`; data: `0x${string}`; value?: bigint } }
  | { ok: false; error: string };

export async function trySponsorWithBiconomy(
  to: `0x${string}`, 
  data: `0x${string}`, 
  value: bigint = 0n
): Promise<SponsorResult> {
  const apiKey = process.env.BICONOMY_API_KEY;
  const paymasterUrl = process.env.BICONOMY_PAYMASTER_URL;

  if (!apiKey || !paymasterUrl) {
    return { ok: false, error: 'missing_biconomy_config' };
  }

  try {
    // Minimal placeholder: some paymasters accept "sponsor this calldata" style JSON.
    // Adjust the payload shape to match your actual paymaster's API spec.
    const { data: res } = await axios.post(
      paymasterUrl,
      {
        to,
        data,
        value: value.toString(),
        chainId: Number(process.env.BNB_CHAIN_ID || 97),
      },
      {
        headers: { 
          'x-api-key': apiKey, 
          'Content-Type': 'application/json' 
        },
        timeout: 10_000,
      }
    );

    // If paymaster returns an updated tx payload or a signature, normalize here.
    // For this stub, assume it returns the same to/data/value when approved.
    if (res?.ok) {
      return { 
        ok: true, 
        tx: { 
          to, 
          data, 
          value 
        } 
      };
    }
    return { 
      ok: false, 
      error: 'paymaster_rejected' 
    };
  } catch (e: any) {
    console.error('Biconomy sponsorship error:', e.message);
    return { 
      ok: false, 
      error: e?.message || 'paymaster_error' 
    };
  }
}

// Helper to get a human-readable error message
export function getSponsorErrorMessage(error: string): string {
  const errors: Record<string, string> = {
    'missing_biconomy_config': 'Gas sponsorship is not configured',
    'paymaster_rejected': 'Transaction rejected by paymaster',
    'paymaster_error': 'Error with paymaster service',
  };
  
  return errors[error] || 'Failed to sponsor transaction';
}
