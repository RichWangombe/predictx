import { Abi, createPublicClient, createWalletClient, http } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { bscTestnet } from 'viem/chains';

// RPC configuration
const RPC_URL = process.env.BNB_RPC_URL || 'https://bsc-testnet.publicnode.com';

// Router and operator configuration
const ROUTER = process.env.ROUTER_CONTRACT_ADDRESS;
const OP_PK_RAW = process.env.OPERATOR_PRIVATE_KEY;

// Exported router address (may be undefined if not configured)
export const routerAddress = ROUTER as `0x${string}` | undefined;

// Public client (read-only)
export const publicClient = createPublicClient({
  chain: bscTestnet,
  transport: http(RPC_URL),
});

// Wallet client (used for sending transactions). May be undefined if no operator key.
export const walletClient = OP_PK_RAW
  ? createWalletClient({
      account: privateKeyToAccount(
        OP_PK_RAW.startsWith('0x')
          ? (OP_PK_RAW as `0x${string}`)
          : (`0x${OP_PK_RAW}` as `0x${string}`)
      ),
      chain: bscTestnet,
      transport: http(RPC_URL),
    })
  : undefined;

// Minimal router ABI for routeTrade
export const routerAbi = [
  {
    type: 'function',
    name: 'routeTrade',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'marketId', type: 'bytes32' },
      { name: 'sideYes', type: 'bool' },
      { name: 'amount', type: 'uint256' },
      { name: 'protocolKey', type: 'bytes32' },
      { name: 'extraData', type: 'bytes' },
    ],
    outputs: [],
  },
] as const satisfies Abi;

// Helper: are we fully configured for real on-chain sends?
export function isOnchainReady() {
  return !!(RPC_URL && ROUTER && OP_PK_RAW);
}
