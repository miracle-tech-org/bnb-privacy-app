import { targetChain } from "configs/chains.config";
import { PAYROLL, TOKEN, payrollAbi, tokenAbi } from "configs/contracts.config";

export const chainId = targetChain.id;
export const payroll = { address: PAYROLL, abi: payrollAbi, chainId };
export const token = { address: TOKEN, abi: tokenAbi, chainId };
