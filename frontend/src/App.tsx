import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { parseEther, formatEther } from "viem";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ACCENT = "#4ade80";

const ABI = [
  { name: "send", type: "function", stateMutability: "payable", inputs: [{ name: "recipient", type: "address" }, { name: "message", type: "string" }], outputs: [{ type: "uint256" }] },
  { name: "redeem", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "getCard", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ type: "tuple", components: [{ name: "sender", type: "address" }, { name: "recipient", type: "address" }, { name: "amount", type: "uint256" }, { name: "message", type: "string" }, { name: "redeemed", type: "bool" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "getMySent", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
  { name: "getMyReceived", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
  { name: "totalCards", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;

const s: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", background: "#080b14", color: "#e2e8f0", fontFamily: "Inter,sans-serif", padding: "24px" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 },
  title: { fontSize: 24, fontWeight: 700, color: ACCENT },
  tabs: { display: "flex", gap: 8, marginBottom: 24 },
  tab: (a: boolean) => ({ padding: "8px 20px", borderRadius: 8, border: "none", cursor: "pointer", background: a ? ACCENT : "#1e2533", color: a ? "#000" : "#94a3b8", fontWeight: 600 }),
  card: { background: "#111827", borderRadius: 12, padding: 20, marginBottom: 16, border: "1px solid #1e2533" },
  label: { display: "block", fontSize: 13, color: "#94a3b8", marginBottom: 6 },
  input: { width: "100%", background: "#1e2533", border: "1px solid #374151", borderRadius: 8, padding: "10px 14px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" as const, marginBottom: 14 },
  btn: { background: ACCENT, color: "#000", border: "none", borderRadius: 8, padding: "10px 20px", fontWeight: 700, cursor: "pointer", fontSize: 14 },
};

function CardDisplay({ id, canRedeem }: { id: bigint; canRedeem?: boolean }) {
  const { data } = useReadContract({ address: ADDR, abi: ABI, functionName: "getCard", args: [id] });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading } = useWaitForTransactionReceipt({ hash });
  if (!data) return null;
  const [sender, , amount, message, redeemed] = data as [string, string, bigint, string, boolean, bigint];
  return (
    <div style={{ ...s.card, background: redeemed ? "#111827" : "#0a2040", border: `1px solid ${redeemed ? "#1e2533" : ACCENT}` }}>
      <div style={{ textAlign: "center" as const, padding: "8px 0" }}>
        <div style={{ fontSize: 40, marginBottom: 8 }}>🎁</div>
        <div style={{ fontSize: 20, fontWeight: 700, color: ACCENT, marginBottom: 4 }}>{formatEther(amount)} ETH</div>
        {message && <div style={{ fontSize: 14, color: "#94a3b8", fontStyle: "italic", marginBottom: 8 }}>"{message}"</div>}
        <div style={{ fontSize: 12, color: "#64748b" }}>From {sender.slice(0, 10)}...</div>
        {redeemed ? (
          <div style={{ marginTop: 12, fontSize: 13, color: "#64748b" }}>✓ Redeemed</div>
        ) : canRedeem ? (
          <button style={{ ...s.btn, marginTop: 12, opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "redeem", args: [id] })} disabled={isPending || isLoading}>
            {isPending || isLoading ? "Redeeming..." : "Redeem Gift 🎁"}
          </button>
        ) : null}
      </div>
    </div>
  );
}

export default function App() {
  const { isConnected } = useAccount();
  const [tab, setTab] = useState<"received" | "sent" | "send">("received");
  const [recipient, setRecipient] = useState(""); const [message, setMessage] = useState(""); const [amount, setAmount] = useState("0.01");
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: confirming } = useWaitForTransactionReceipt({ hash });
  const { data: sent } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMySent" });
  const { data: received } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMyReceived" });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalCards" });

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div><div style={s.title}>🎁 GiftCard</div><div style={{ fontSize: 13, color: "#64748b" }}>Send crypto gift cards • {total?.toString() ?? 0} cards</div></div>
        <ConnectButton />
      </div>
      {!isConnected ? <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>Connect wallet to send or receive gifts</div> : (
        <>
          <div style={s.tabs}>
            <button style={s.tab(tab === "received")} onClick={() => setTab("received")}>Received ({(received as bigint[])?.length ?? 0})</button>
            <button style={s.tab(tab === "sent")} onClick={() => setTab("sent")}>Sent ({(sent as bigint[])?.length ?? 0})</button>
            <button style={s.tab(tab === "send")} onClick={() => setTab("send")}>Send Gift</button>
          </div>
          {tab === "received" && <div>{(received as bigint[])?.length ? (received as bigint[]).map(id => <CardDisplay key={id.toString()} id={id} canRedeem />) : <div style={{ color: "#64748b", padding: 20 }}>No gifts received</div>}</div>}
          {tab === "sent" && <div>{(sent as bigint[])?.length ? (sent as bigint[]).map(id => <CardDisplay key={id.toString()} id={id} />) : <div style={{ color: "#64748b", padding: 20 }}>No gifts sent</div>}</div>}
          {tab === "send" && (
            <div style={s.card}>
              <label style={s.label}>Recipient Address</label>
              <input style={s.input} value={recipient} onChange={e => setRecipient(e.target.value)} placeholder="0x..." />
              <label style={s.label}>Message</label>
              <input style={s.input} value={message} onChange={e => setMessage(e.target.value)} placeholder="Happy birthday! 🎂" />
              <label style={s.label}>Amount (ETH)</label>
              <input type="number" style={s.input} value={amount} onChange={e => setAmount(e.target.value)} step="0.001" />
              <button style={{ ...s.btn, opacity: (isPending || confirming) ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "send", args: [recipient as `0x${string}`, message], value: parseEther(amount || "0") })} disabled={isPending || confirming}>
                {isPending || confirming ? "Sending..." : "Send Gift Card 🎁"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
