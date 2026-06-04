import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ACCENT = "#fbbf24";

const ABI = [
  { name: "create", type: "function", stateMutability: "nonpayable", inputs: [{ name: "question", type: "string" }, { name: "options", type: "string[]" }, { name: "duration", type: "uint256" }], outputs: [{ type: "uint256" }] },
  { name: "vote", type: "function", stateMutability: "nonpayable", inputs: [{ name: "pollId", type: "uint256" }, { name: "optionIndex", type: "uint256" }], outputs: [] },
  { name: "getPoll", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ type: "tuple", components: [{ name: "creator", type: "address" }, { name: "question", type: "string" }, { name: "options", type: "string[]" }, { name: "votes", type: "uint256[]" }, { name: "endsAt", type: "uint256" }, { name: "totalVotes", type: "uint256" }] }] },
  { name: "getMyPolls", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
  { name: "getRecent", type: "function", stateMutability: "view", inputs: [{ name: "count", type: "uint256" }], outputs: [{ type: "uint256[]" }] },
  { name: "hasVoted", type: "function", stateMutability: "view", inputs: [{ name: "pollId", type: "uint256" }, { name: "voter", type: "address" }], outputs: [{ type: "bool" }] },
  { name: "totalPolls", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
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
  btn: { background: ACCENT, color: "#000", border: "none", borderRadius: 8, padding: "10px 20px", fontWeight: 700, cursor: "pointer", fontSize: 14, marginRight: 8 },
};

type Poll = { creator: string; question: string; options: string[]; votes: bigint[]; endsAt: bigint; totalVotes: bigint };

function PollCard({ id }: { id: bigint }) {
  const { address } = useAccount();
  const { data, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "getPoll", args: [id] });
  const { data: voted } = useReadContract({ address: ADDR, abi: ABI, functionName: "hasVoted", args: [id, address ?? "0x0000000000000000000000000000000000000000"] });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading } = useWaitForTransactionReceipt({ hash });
  if (!data) return null;
  const poll = data as Poll;
  const ended = Date.now() / 1000 > Number(poll.endsAt);
  const maxVotes = poll.votes.reduce((m, v) => v > m ? v : m, 0n);
  return (
    <div style={s.card}>
      <div style={{ fontWeight: 700, marginBottom: 4 }}>{poll.question}</div>
      <div style={{ fontSize: 12, color: "#64748b", marginBottom: 12 }}>
        {poll.totalVotes.toString()} votes • {ended ? "Ended" : `Ends ${new Date(Number(poll.endsAt) * 1000).toLocaleString()}`}
      </div>
      {poll.options.map((opt, i) => {
        const pct = poll.totalVotes > 0n ? Number(poll.votes[i] * 100n / poll.totalVotes) : 0;
        const isWinner = ended && poll.votes[i] === maxVotes && maxVotes > 0n;
        return (
          <div key={i} style={{ marginBottom: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 4 }}>
              <span style={{ color: isWinner ? ACCENT : "#e2e8f0", fontWeight: isWinner ? 700 : 400 }}>{opt}</span>
              <span style={{ color: "#64748b" }}>{pct}% ({poll.votes[i].toString()})</span>
            </div>
            <div style={{ height: 6, borderRadius: 3, background: "#1e2533", overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${pct}%`, background: isWinner ? ACCENT : "#374151", transition: "width 0.3s" }} />
            </div>
            {!voted && !ended && (
              <button style={{ marginTop: 6, padding: "4px 12px", background: "#1e2533", color: "#94a3b8", border: `1px solid #374151`, borderRadius: 6, cursor: "pointer", fontSize: 12, opacity: isPending || isLoading ? 0.6 : 1 }}
                onClick={() => { writeContract({ address: ADDR, abi: ABI, functionName: "vote", args: [id, BigInt(i)] }); }} disabled={isPending || isLoading}>
                Vote
              </button>
            )}
          </div>
        );
      })}
      {voted && <div style={{ fontSize: 12, color: "#4ade80", marginTop: 8 }}>✓ You voted</div>}
    </div>
  );
}

export default function App() {
  const { isConnected } = useAccount();
  const [tab, setTab] = useState<"polls" | "create">("polls");
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [duration, setDuration] = useState("24");
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: confirming } = useWaitForTransactionReceipt({ hash });
  const { data: recent } = useReadContract({ address: ADDR, abi: ABI, functionName: "getRecent", args: [20n] });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalPolls" });

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div><div style={s.title}>🗳️ CrowdVote</div><div style={{ fontSize: 13, color: "#64748b" }}>Multi-option polls on-chain • {total?.toString() ?? 0} polls</div></div>
        <ConnectButton />
      </div>
      {!isConnected ? <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>Connect wallet to vote</div> : (
        <>
          <div style={s.tabs}>
            <button style={s.tab(tab === "polls")} onClick={() => setTab("polls")}>Live Polls</button>
            <button style={s.tab(tab === "create")} onClick={() => setTab("create")}>Create Poll</button>
          </div>
          {tab === "polls" && <div>{(recent as bigint[])?.length ? [...(recent as bigint[])].reverse().map(id => <PollCard key={id.toString()} id={id} />) : <div style={{ color: "#64748b", padding: 20 }}>No polls yet</div>}</div>}
          {tab === "create" && (
            <div style={s.card}>
              <div style={{ fontWeight: 700, marginBottom: 16 }}>Create a Poll</div>
              <label style={s.label}>Question</label>
              <input style={s.input} value={question} onChange={e => setQuestion(e.target.value)} placeholder="What do you want to ask?" />
              <label style={s.label}>Options (2–4)</label>
              {options.map((opt, i) => (
                <input key={i} style={{ ...s.input, marginBottom: 8 }} value={opt} onChange={e => { const o = [...options]; o[i] = e.target.value; setOptions(o); }} placeholder={`Option ${i + 1}`} />
              ))}
              <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
                {options.length < 4 && <button style={{ ...s.btn, background: "#1e2533", color: "#94a3b8", fontSize: 12, padding: "6px 12px" }} onClick={() => setOptions([...options, ""])}>+ Add Option</button>}
                {options.length > 2 && <button style={{ ...s.btn, background: "#1e2533", color: "#94a3b8", fontSize: 12, padding: "6px 12px" }} onClick={() => setOptions(options.slice(0, -1))}>- Remove</button>}
              </div>
              <label style={s.label}>Duration (hours)</label>
              <input type="number" style={s.input} value={duration} onChange={e => setDuration(e.target.value)} min="1" max="720" />
              <button style={{ ...s.btn, opacity: (isPending || confirming) ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "create", args: [question, options.filter(o => o.trim()), BigInt(Number(duration) * 3600)] })} disabled={isPending || confirming}>
                {isPending || confirming ? "Creating..." : "Create Poll 🗳️"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
