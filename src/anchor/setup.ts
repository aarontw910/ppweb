import { IdlAccounts, Idl, Program } from "@coral-xyz/anchor";
import IDL from "./pumpfun.json";
import { clusterApiUrl, Connection, PublicKey } from "@solana/web3.js";
 
const DEVNET_RPC = 'https://devnet.helius-rpc.com/?api-key=d4b066f7-15d5-45ad-ac46-cde3eb26028a';
const RPC = DEVNET_RPC;

export const programId = new PublicKey("44444");

export const POOL_ADMIN_PUB_KEY = new PublicKey("aaaaaa");