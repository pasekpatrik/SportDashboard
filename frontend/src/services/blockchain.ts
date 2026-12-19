import { BrowserProvider, Contract, ethers } from 'ethers';
import { supabase } from '@/lib/supabase';

const contractAddress = (import.meta as ImportMeta & { env: Record<string, string> }).env.VITE_TIP_REGISTRY_ADDRESS;
const rpcUrl = (import.meta as ImportMeta & { env: Record<string, string> }).env.VITE_BLOCKCHAIN_RPC || 'http://127.0.0.1:8545';

const abi = [
  'function publishTip(bytes32 tipId, bytes32 tipHash, string matchName, string pick, uint256 probability) external',
  'function getTipCount() view returns (uint256)',
  'function getTipId(uint256 index) view returns (bytes32)',
  'function getTip(bytes32 tipId) view returns (tuple(bytes32 tipHash,string matchName,string pick,uint256 probability,uint64 publishedAt,address publisher))',
];

export interface OnChainTip {
  tipId: string;
  tipHash: string;
  matchName: string;
  pick: string;
  probability: number;
  publishedAt: number;
  publisher: string;
  transactionHash: string;
}

declare global {
  interface Window {
    ethereum?: {
      request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
    };
  }
}

export function isWalletAvailable() {
  return Boolean(window.ethereum);
}

function getAddress() {
  if (!contractAddress) throw new Error('Nastavte VITE_TIP_REGISTRY_ADDRESS po nasazení kontraktu.');
  return contractAddress;
}

export async function publishTip(tipId: string, matchName: string, pick: string, probability: number) {
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new Error('Pro publikování tipu se nejprve přihlaste.');
  if (!window.ethereum) throw new Error('Nainstalujte nebo otevřete MetaMask.');
  await window.ethereum.request({ method: 'eth_requestAccounts' });

  const provider = new BrowserProvider(window.ethereum);
  const signer = await provider.getSigner();
  const registry = new Contract(getAddress(), abi, signer);
  const tipHash = ethers.keccak256(ethers.toUtf8Bytes(JSON.stringify({ tipId, matchName, pick, probability })));
  const id = ethers.keccak256(ethers.toUtf8Bytes(tipId));

  const tx = await registry.publishTip(id, tipHash, matchName, pick, probability);
  const receipt = await tx.wait();
  return { tipId: id, tipHash, transactionHash: receipt.hash };
}

export async function readPublishedTips(): Promise<OnChainTip[]> {
  if (!contractAddress) return [];
  const provider = new ethers.JsonRpcProvider(rpcUrl);
  const registry = new Contract(getAddress(), abi, provider);
  const count = Number(await registry.getTipCount());
  const tips: OnChainTip[] = [];

  for (let index = 0; index < count; index += 1) {
    const tipId = await registry.getTipId(index);
    const tip = await registry.getTip(tipId);
    tips.push({
      tipId,
      tipHash: tip.tipHash,
      matchName: tip.matchName,
      pick: tip.pick,
      probability: Number(tip.probability),
      publishedAt: Number(tip.publishedAt),
      publisher: tip.publisher,
      transactionHash: '',
    });
  }

  return tips.reverse();
}
