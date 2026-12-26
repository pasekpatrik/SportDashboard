import { keccak256, stringToHex } from "viem";

export function getTipId(tipId: string) {
  return keccak256(stringToHex(tipId));
}

export function getTipHash(
  tipId: string,
  matchName: string,
  tip: string,
  probability: number,
  oddsBps: number,
  matchAt: number,
) {
  return keccak256(stringToHex(JSON.stringify({ tipId, matchName, tip, probability, oddsBps, matchAt })));
}
