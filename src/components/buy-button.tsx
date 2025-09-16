import { useState } from "react";
import { useConnection, useWallet, useAnchorWallet } from "@solana/wallet-adapter-react";
import { BN } from 'bn.js';
import { programId, POOL_ADMIN_PUB_KEY } from "../anchor/setup";
import { 
    PublicKey, 
    SystemProgram, 
    Connection,
    SYSVAR_RENT_PUBKEY,
    LAMPORTS_PER_SOL 
} from '@solana/web3.js';
import { 
    getAssociatedTokenAddressSync, 
    TOKEN_PROGRAM_ID, 
    ASSOCIATED_TOKEN_PROGRAM_ID 
  } from "@solana/spl-token";

import { AnchorProvider, Wallet, Idl, Program } from "@coral-xyz/anchor";
import IDL from "../anchor/pumpfun.json";
import {
  getAmmConfigAddress, getAuthAddress, getPoolAddress, getPoolVaultAddress, getPoolLpMintAddress, getOrcleAccountAddress
} from '../anchor/pda'
import NodeWallet from "@coral-xyz/anchor/dist/cjs/nodewallet";
 
global.Buffer = require('buffer').Buffer;

const DEVNET_RPC = 'https://devnet.helius-rpc.com/?api-key=d4b066f7-15d5-45ad-ac46-cde3eb26028a';
const RPC = DEVNET_RPC;

const pool_id = new PublicKey("AbEraNgYy8KB8a1qnjVpJUfrWQxSVKfN7DeEfdoy4Tn5")
const SOL : PublicKey = new PublicKey("So11111111111111111111111111111111111111112")
const vault = new PublicKey("ssss");
const dev = new PublicKey("xxxx");

const cpSwapProgram = new PublicKey(
  "CPMDWBwJDtYax9qW7AyRuVC19Cc4L4Vcy4n2BHAbHkCW"
);
const configAddress = new PublicKey(
  "7rQ1QFNosMkUCuh7Z7fPbTHvh73b68sQYdirycEzJVuw"
);
const createPoolFeeReceive = new PublicKey(
  "DNXgeM9EiiaAbaWvwjHj9fQQLAX5ZsfHyvmYUNRAdNC8"
);


async function getProvider(rpc: string, wallet : NodeWallet) {
    /* create the provider and return it to the caller */
    /* network set to local network for now */
    const network = rpc;
    const connection = new Connection(network, "processed");

    const provider = new AnchorProvider(
      connection, wallet, {
        skipPreflight: true
      }
    );
    return provider;
}

export default function BuyButton() {
  const { publicKey, sendTransaction } = useWallet();
  const wallet = useAnchorWallet();
  const { connection } = useConnection();
  const [isLoading, setIsLoading] = useState(false);

  const onClick = async () => {
    if (!publicKey) return;
 
    setIsLoading(true);
 
    try {
          const splTokenMint : PublicKey = PublicKey.findProgramAddressSync([
            pool_id.toBuffer(),
            Buffer.from("create_token_pool")
          ], 
          programId
        )[0];
        const vaultFeeInfo = PublicKey.findProgramAddressSync([
            Buffer.from("initialize"),
          ], 
          programId
        )[0];
        console.log(`vaultFeeInfo: ${vaultFeeInfo}`)
        const pool = PublicKey.findProgramAddressSync(
            [
                POOL_ADMIN_PUB_KEY.toBuffer(),
                splTokenMint.toBuffer(),
                Buffer.from("pool")
            ], 
            programId
        )[0];
        const input = new BN(10 ** 7);
        const poolNativeAccount = PublicKey.findProgramAddressSync(
          [
            splTokenMint.toBuffer(),
            POOL_ADMIN_PUB_KEY.toBuffer(),
            Buffer.from("pool_native_account_seed"),
          ],
          programId
        )[0];

        const traderTokenAccount = getAssociatedTokenAddressSync(splTokenMint, publicKey, true);
        const poolTokenAccount = getAssociatedTokenAddressSync(splTokenMint, pool, true);
                
        const token0 = SOL > splTokenMint ? SOL : splTokenMint;
        const token1 = SOL > splTokenMint ? splTokenMint : SOL;

        const [authority] = await getAuthAddress(cpSwapProgram);
        const [poolAddress] = await getPoolAddress(
          configAddress,
          token0,
          token1,
          cpSwapProgram
        );
        const [lpMintAddress] = await getPoolLpMintAddress(
          poolAddress,
          cpSwapProgram
        );
        const [vault0] = await getPoolVaultAddress(
          poolAddress,
          token0,
          cpSwapProgram
        );
        const [vault1] = await getPoolVaultAddress(
          poolAddress,
          token1,
          cpSwapProgram
        );
        const [creatorLpTokenAddress] = await PublicKey.findProgramAddress(
          [
            publicKey.toBuffer(),
            TOKEN_PROGRAM_ID.toBuffer(),
            lpMintAddress.toBuffer(),
          ],
          ASSOCIATED_TOKEN_PROGRAM_ID
          // ASSOCIATED_PROGRAM_ID
        );
      
        const [observationAddress] = await getOrcleAccountAddress(
          poolAddress,
          cpSwapProgram
        );
      
        if (wallet) {
            const provider = await getProvider(RPC, wallet as NodeWallet);
            const program = new Program(IDL as Idl, programId, provider);

            let account_list = {
                pool: pool,
                trader: publicKey,
                splTokenMint: splTokenMint,
                vaultFeeInfo: vaultFeeInfo,
                vault: vault,
                dev: dev,
                poolTokenAccount: poolTokenAccount,
                poolNativeAccount: poolNativeAccount,
                traderTokenAccount: traderTokenAccount,
                tokenProgram: TOKEN_PROGRAM_ID,
                systemProgram: SystemProgram.programId,
                associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
                rent: SYSVAR_RENT_PUBKEY,
            };
            let transaction = await program.methods
                .swapExactSolsForTokens(input, new BN(100))
                .accounts(account_list)
                .transaction();
                
            await provider.sendAndConfirm(transaction);
            console.log(
                `View on explorer: https://solana.fm/tx/${transaction}?cluster=devnet`,
            );
        }
    } catch (error) {
      console.log(error);
    } finally {
      setIsLoading(false);
    }
  };
 
  return (
    <button className="w-24" onClick={onClick} disabled={!publicKey}>
      {isLoading ? "Loading" : "Buy 0.01 SOL"}
    </button>
  );
}