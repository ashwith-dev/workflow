"use client";

import React, { useState, useEffect, useRef } from "react";
import { 
  CheckCircle, 
  AlertTriangle, 
  FileText, 
  Mic, 
  Image as ImageIcon, 
  Cpu, 
  RotateCw, 
  Smartphone, 
  Monitor, 
  Columns, 
  Search, 
  SlidersHorizontal,
  ChevronRight, 
  Database,
  ArrowRight,
  TrendingUp,
  Sparkles,
  ClipboardCheck,
  Check,
  User,
  Plus,
  Lock,
  Mail,
  LogOut,
  Ticket
} from "lucide-react";

// Types
interface Task {
  id: string;
  title: string;
  description: string;
  status: string;
}

interface WorkerTicket {
  id: string;
  task_id: string;
  title: string;
  description: string;
  status: "pending" | "verified" | "flagged";
  score: number | null;
  rationale: string | null;
}

interface AuditedLog {
  id: string;
  task_description: string;
  worker_log: string;
  image_attached: boolean;
  task_opened_timestamp: number;
  submission_timestamp: number;
  time_taken_seconds: number;
  word_count: number;
  score: number;
  is_flagged: boolean;
  rationale: string;
  evaluated_at: number;
}

// Fallback Mock Tasks
const FALLBACK_TASKS: Task[] = [
  {
    id: "t1",
    title: "Line 3 Eco-Kraft Boxes",
    description: "Inspect and seal 200 units of eco-kraft boxes on Line 3, ensuring no tears or misaligned flaps before palletising.",
    status: "In Progress"
  },
  {
    id: "t2",
    title: "Line 1 Burger Boxes",
    description: "Run 5,000 biodegradable PLA-coated burger boxes on Line 1, verifying temperature seal at 165C.",
    status: "In Progress"
  },
  {
    id: "t3",
    title: "Line 5 Adhesive Calibration",
    description: "Calibrate adhesive spray nozzles for plant-based wax coating on Line 5, checking flow rates match 25ml/min.",
    status: "In Progress"
  },
  {
    id: "t4",
    title: "Line 2 PLA Lids",
    description: "Extrude 10,000 PLA compostable drink lids on Line 2, checking for clarity and rim consistency.",
    status: "In Progress"
  }
];

// Fallback Pre-populated Shift Logs
const FALLBACK_LOGS: AuditedLog[] = [
  {
    id: "log_mock_1",
    task_description: "Inspect and seal 200 units of eco-kraft boxes on Line 3, ensuring no tears or misaligned flaps before palletising.",
    worker_log: "Line 3 is fully operational. Completed inspection of 200 eco-kraft boxes. Found exactly 3 units with misaligned flaps and set them aside for rework. The remaining 197 units were successfully sealed and moved to Pallet Bay 4 by 14:35.",
    image_attached: true,
    task_opened_timestamp: Date.now() / 1000 - 600,
    submission_timestamp: Date.now() / 1000 - 540,
    time_taken_seconds: 60,
    word_count: 42,
    score: 95,
    is_flagged: false,
    rationale: "Exemplary log showing clear physical verification (quantity, line checks) matching the assigned eco-packaging guidelines.",
    evaluated_at: Date.now() / 1000 - 540
  },
  {
    id: "log_mock_2",
    task_description: "Run 5,000 biodegradable PLA-coated burger boxes on Line 1, verifying temperature seal at 165C.",
    worker_log: "completed the task successfully, no issues today. everything is working perfectly.",
    image_attached: false,
    task_opened_timestamp: Date.now() / 1000 - 1200,
    submission_timestamp: Date.now() / 1000 - 1197,
    time_taken_seconds: 3,
    word_count: 11,
    score: 35,
    is_flagged: true,
    rationale: "System Alert: Worker log contains generic compliance statements and lacks physical metrics.",
    evaluated_at: Date.now() / 1000 - 1197
  },
  {
    id: "log_mock_3",
    task_description: "Calibrate adhesive spray nozzles for plant-based wax coating on Line 5, checking flow rates match 25ml/min.",
    worker_log: "Calibration on Line 5 went fine. Cleaned the adhesive nozzles. Run is completed.",
    image_attached: false,
    task_opened_timestamp: Date.now() / 1000 - 2400,
    submission_timestamp: Date.now() / 1000 - 2350,
    time_taken_seconds: 50,
    word_count: 14,
    score: 55,
    is_flagged: false,
    rationale: "Acceptable log, but could provide more precise details on defects or flow rates.",
    evaluated_at: Date.now() / 1000 - 2350
  }
];

// Transcripts used in STT voice simulation
const VOICE_TRANSCRIPTS: Record<string, string> = {
  t1: "Line 3 is fully operational. Completed inspection of 200 eco-kraft boxes. Found exactly 3 units with misaligned flaps and set them aside for rework. The remaining 197 units were successfully sealed and moved to Pallet Bay 4 by 14:35.",
  t2: "Line 1 successfully run for the shift. Produced a total of 5,000 biodegradable burger boxes. Verified temperature seal was holding at 165 degrees Celsius with no adhesive leakage. Everything palletized.",
  t3: "Completed calibration on Line 5. Cleaned and checked adhesive spray nozzles. Flow rates were adjusted and tested, now matching the required 25 milliliters per minute exactly. Plant-based wax coating looks solid.",
  t4: "Line 2 PLA lid run is done. Extruded 10,000 PLA compostable drink lids. Ran checks on clarity and rim consistency every 1,000 units. No defects found, rims are fully rigid."
};

const API_BASE_URL = "http://localhost:8000/api/v1";

export default function Home() {
  // Authentication Role State: "guest", "worker", "manager", "arena"
  const [currentRole, setCurrentRole] = useState<"guest" | "worker" | "manager" | "arena">("guest");
  
  // Login input states
  const [loginEmail, setLoginEmail] = useState<string>("");
  const [loginPassword, setLoginPassword] = useState<string>("");
  const [loginError, setLoginError] = useState<string>("");

  // Connection config states
  const [apiConnected, setApiConnected] = useState<boolean>(true);
  const [apiType, setApiType] = useState<"database" | "local_resilient">("database");

  // Core Data State
  const [tasks, setTasks] = useState<Task[]>(FALLBACK_TASKS);
  const [selectedTask, setSelectedTask] = useState<Task>(FALLBACK_TASKS[0]);
  const [logsFeed, setLogsFeed] = useState<AuditedLog[]>(FALLBACK_LOGS);

  // Worker Tickets System
  const [workerTickets, setWorkerTickets] = useState<WorkerTicket[]>([
    {
      id: "TK-301",
      task_id: "t1",
      title: "Line 3 Eco-Kraft Boxes",
      description: "Inspect and seal 200 units of eco-kraft boxes on Line 3, ensuring no tears or misaligned flaps before palletising.",
      status: "pending",
      score: null,
      rationale: null
    },
    {
      id: "TK-102",
      task_id: "t2",
      title: "Line 1 Burger Boxes",
      description: "Run 5,000 biodegradable PLA-coated burger boxes on Line 1, verifying temperature seal at 165C.",
      status: "pending",
      score: null,
      rationale: null
    },
    {
      id: "TK-505",
      task_id: "t3",
      title: "Line 5 Adhesive Calibration",
      description: "Calibrate adhesive spray nozzles for plant-based wax coating on Line 5, checking flow rates match 25ml/min.",
      status: "pending",
      score: null,
      rationale: null
    },
    {
      id: "TK-204",
      task_id: "t4",
      title: "Line 2 PLA Lids",
      description: "Extrude 10,000 PLA compostable drink lids on Line 2, checking for clarity and rim consistency.",
      status: "pending",
      score: null,
      rationale: null
    }
  ]);
  const [activeTicketId, setActiveTicketId] = useState<string>("TK-301");

  // Worker Interface Form States
  const [workerLog, setWorkerLog] = useState<string>("");
  const [imageAttached, setImageAttached] = useState<boolean>(false);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [secondsRecording, setSecondsRecording] = useState<number>(0);
  const [taskOpenedTimestamp, setTaskOpenedTimestamp] = useState<number>(Date.now() / 1000);
  const [timeSinceOpen, setTimeSinceOpen] = useState<number>(0);
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [lastWorkerResult, setLastWorkerResult] = useState<{
    score: number;
    is_flagged: boolean;
    rationale: string;
  } | null>(null);

  // Manager Interface Search / Briefing States
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [activeFilter, setActiveFilter] = useState<"all" | "flagged" | "verified">("all");
  const [isGeneratingBriefing, setIsGeneratingBriefing] = useState<boolean>(false);
  const [briefing, setBriefing] = useState<string>("");
  const [briefingTerminalText, setBriefingTerminalText] = useState<string[]>([]);
  const [copiedBriefing, setCopiedBriefing] = useState<boolean>(false);

  // Recording timers
  const recordingTimer = useRef<NodeJS.Timeout | null>(null);
  const openTimeTimer = useRef<NodeJS.Timeout | null>(null);

  // ---------------------------------------------------------------------------
  // Bootstrapping: Check API Status & Fetch Initial Data
  // ---------------------------------------------------------------------------
  
  useEffect(() => {
    const checkApiStatus = async () => {
      try {
        const response = await fetch("http://localhost:8000/");
        if (response.ok) {
          setApiConnected(true);
          const backendConfig = await fetch(`${API_BASE_URL}/tasks`);
          if (backendConfig.ok) {
            setApiType("database");
          }
        } else {
          setApiConnected(false);
          setApiType("local_resilient");
        }
      } catch (err) {
        setApiConnected(false);
        setApiType("local_resilient");
      }
    };

    checkApiStatus();
  }, []);

  // Fetch initial tasks & logs if API is online
  useEffect(() => {
    const fetchInitialData = async () => {
      if (!apiConnected) return;

      try {
        const tasksRes = await fetch(`${API_BASE_URL}/tasks`);
        if (tasksRes.ok) {
          const tasksData = await tasksRes.json();
          setTasks(tasksData);
          
          // Re-map tickets if server provides custom tasks list
          const mappedTickets = tasksData.map((t: Task, idx: number) => ({
            id: `TK-${101 + idx * 17}`,
            task_id: t.id,
            title: t.title,
            description: t.description,
            status: "pending",
            score: null,
            rationale: null
          }));
          setWorkerTickets(mappedTickets);
          setActiveTicketId(mappedTickets[0].id);
          setSelectedTask(tasksData[0]);
        }

        const logsRes = await fetch(`${API_BASE_URL}/logs`);
        if (logsRes.ok) {
          const logsData = await logsRes.json();
          if (logsData.length > 0) {
            setLogsFeed(logsData);
          }
        }
      } catch (err) {
        console.error("Error loading server data:", err);
      }
    };

    fetchInitialData();
  }, [apiConnected]);

  // Track ticket opened duration for velocity check visualizer
  useEffect(() => {
    if (openTimeTimer.current) clearInterval(openTimeTimer.current);

    setTaskOpenedTimestamp(Date.now() / 1000);
    setTimeSinceOpen(0);

    openTimeTimer.current = setInterval(() => {
      setTimeSinceOpen((prev) => prev + 1);
    }, 1000);

    return () => {
      if (openTimeTimer.current) clearInterval(openTimeTimer.current);
    };
  }, [selectedTask, activeTicketId]);

  // ---------------------------------------------------------------------------
  // Authentication Actions
  // ---------------------------------------------------------------------------

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");

    const email = loginEmail.trim().toLowerCase();
    
    // Quick role verification
    if (email === "operator.line3@plato.com" || email === "operator") {
      setCurrentRole("worker");
      // Find operator's line 3 task
      const line3Ticket = workerTickets.find(t => t.task_id === "t1") || workerTickets[0];
      handleTicketSelect(line3Ticket.id);
    } else if (email === "manager.ops@plato.com" || email === "manager") {
      setCurrentRole("manager");
    } else {
      setLoginError("Invalid credentials. Try using our Quick Access Demo Roles.");
    }
  };

  const handleQuickLogin = (role: "worker" | "manager" | "arena") => {
    setLoginError("");
    if (role === "worker") {
      setLoginEmail("operator.line3@plato.com");
      setLoginPassword("********");
      setCurrentRole("worker");
      const line3Ticket = workerTickets.find(t => t.task_id === "t1") || workerTickets[0];
      handleTicketSelect(line3Ticket.id);
    } else if (role === "manager") {
      setLoginEmail("manager.ops@plato.com");
      setLoginPassword("********");
      setCurrentRole("manager");
    } else if (role === "arena") {
      setCurrentRole("arena");
      // Set default selected task for the mobile viewport in arena
      handleTaskChange("t1");
    }
  };

  const handleSignOut = () => {
    setCurrentRole("guest");
    setLoginEmail("");
    setLoginPassword("");
    setLastWorkerResult(null);
    setWorkerLog("");
    setImageAttached(false);
  };

  // ---------------------------------------------------------------------------
  // Worker Interaction Logic
  // ---------------------------------------------------------------------------

  const handleTicketSelect = (ticketId: string) => {
    const ticket = workerTickets.find(t => t.id === ticketId);
    if (ticket) {
      setActiveTicketId(ticketId);
      const associatedTask = tasks.find(t => t.id === ticket.task_id) || FALLBACK_TASKS[0];
      setSelectedTask(associatedTask);
      setWorkerLog("");
      setImageAttached(false);
      setLastWorkerResult(
        ticket.score !== null 
          ? { score: ticket.score, is_flagged: ticket.status === "flagged", rationale: ticket.rationale || "" }
          : null
      );
    }
  };

  const handleTaskChange = (taskId: string) => {
    const task = tasks.find((t) => t.id === taskId);
    if (task) {
      setSelectedTask(task);
      setWorkerLog("");
      setImageAttached(false);
      setLastWorkerResult(null);
    }
  };

  // STT Voice Recording Simulator
  const toggleRecording = () => {
    if (isRecording) {
      if (recordingTimer.current) clearInterval(recordingTimer.current);
      setIsRecording(false);
      
      const simulatedText = VOICE_TRANSCRIPTS[selectedTask.id] || "";
      
      let currentIdx = 0;
      setWorkerLog("");
      const interval = setInterval(() => {
        if (currentIdx < simulatedText.length) {
          setWorkerLog(simulatedText.slice(0, currentIdx + 4));
          currentIdx += 4;
        } else {
          clearInterval(interval);
        }
      }, 15);
    } else {
      setIsRecording(true);
      setSecondsRecording(0);
      recordingTimer.current = setInterval(() => {
        setSecondsRecording((prev) => prev + 1);
      }, 1000);
    }
  };

  // Evaluate operator log submission
  const handleLogSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workerLog.trim() || isEvaluating) return;

    setIsEvaluating(true);
    setLastWorkerResult(null);

    const submissionTime = Date.now() / 1000;
    const wordCount = workerLog.split(/\s+/).filter(Boolean).length;
    const timeTaken = submissionTime - taskOpenedTimestamp;

    const payload = {
      task_description: selectedTask.description,
      worker_log: workerLog,
      image_attached: imageAttached,
      task_opened_timestamp: taskOpenedTimestamp,
      submission_timestamp: submissionTime,
    };

    let result = null;

    try {
      if (apiConnected) {
        const response = await fetch(`${API_BASE_URL}/evaluate_log`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        });

        if (response.ok) {
          result = await response.json();
        }
      }
    } catch (err) {
      console.warn("Connection to API offline. Using fallback evaluator.");
    }

    // High fidelity Mock evaluator fallback
    if (!result) {
      if (timeTaken < 5 && wordCount > 50) {
        result = {
          score: 0,
          is_flagged: true,
          rationale: "System Alert: Typing velocity indicates unauthorized copy-paste or AI generation."
        };
      } else {
        const logLower = workerLog.toLowerCase();
        let keywordMatches = 0;
        const keywords = ["box", "boxes", "inspect", "inspecting", "seal", "sealing", "units", "line", "nozzle", "PLA", "compostable", "lid", "temp", "celsius", "spray", "calibration", "flaps", "defect"];
        keywords.forEach(kw => {
          if (logLower.includes(kw)) keywordMatches++;
        });

        let score = 15 + Math.min(keywordMatches * 12, 50);
        if (wordCount > 30) score += 15;
        if (/\d+/.test(workerLog)) score += 10;
        if (imageAttached && score >= 50) score = Math.min(score + 5, 100);
        score = Math.min(score, 100);
        
        let isFlagged = score < 50;
        let rationale = "Exemplary log showing clear physical verification (quantity, line checks) matching the assigned eco-packaging guidelines.";
        if (score < 50) {
          rationale = "Highly generic log lacking any verifiable quantities, machine logs, or physical metrics.";
        } else if (score < 75) {
          rationale = "Acceptable log, but could provide more precise details on defects or flow rates.";
        } else if (score < 90) {
          rationale = "Satisfactory report containing specific details and metrics aligned with line operations.";
        }

        result = {
          score: Math.floor(score),
          is_flagged: isFlagged,
          rationale: rationale
        };
      }
    }

    const newAuditedLog: AuditedLog = {
      id: `log_live_${Date.now()}`,
      task_description: selectedTask.description,
      worker_log: workerLog,
      image_attached: imageAttached,
      task_opened_timestamp: taskOpenedTimestamp,
      submission_timestamp: submissionTime,
      time_taken_seconds: timeTaken,
      word_count: wordCount,
      score: result.score,
      is_flagged: result.is_flagged,
      rationale: result.rationale,
      evaluated_at: submissionTime
    };

    // Update tickets array for this specific ticket
    setWorkerTickets((prevTickets) =>
      prevTickets.map((t) =>
        t.id === activeTicketId
          ? {
              ...t,
              status: result.is_flagged ? "flagged" : "verified",
              score: result.score,
              rationale: result.rationale
            }
          : t
      )
    );

    // Update logs lists
    setLastWorkerResult(result);
    setLogsFeed((prev) => [newAuditedLog, ...prev]);
    setIsEvaluating(false);

    // Reset task timers
    setTaskOpenedTimestamp(Date.now() / 1000);
    setTimeSinceOpen(0);
  };

  // ---------------------------------------------------------------------------
  // Manager Logic Handlers
  // ---------------------------------------------------------------------------

  const handleGenerateBriefing = async () => {
    setIsGeneratingBriefing(true);
    setBriefing("");
    setBriefingTerminalText([]);
    setCopiedBriefing(false);

    const logs = [
      "> Establishing secure connection to Plato DB...",
      `> Found ${logsFeed.length} audited submissions for current shift window...`,
      "> Running semantic parsing of Line logs & anomalies...",
      "> Executing Groq Operations Director synthesis model..."
    ];

    let currentLogIdx = 0;
    const logInterval = setInterval(() => {
      if (currentLogIdx < logs.length) {
        setBriefingTerminalText((prev) => [...prev, logs[currentLogIdx]]);
        currentLogIdx++;
      } else {
        clearInterval(logInterval);
        fetchBriefingText();
      }
    }, 850);

    const fetchBriefingText = async () => {
      let briefingText = "";
      
      try {
        if (apiConnected) {
          const response = await fetch(`${API_BASE_URL}/briefing/generate_briefing`);
          if (response.ok) {
            const data = await response.json();
            briefingText = data.briefing;
          }
        }
      } catch (err) {
        console.warn("Connection to briefing offline, generating briefing locally.");
      }

      if (!briefingText) {
        const scores = logsFeed.map(l => l.score);
        const flaggedCount = logsFeed.filter(l => l.is_flagged).length;
        const total = logsFeed.length;
        const avg = scores.reduce((a,b) => a+b, 0) / (total || 1);
        const passed = total - flaggedCount;

        const sentence1 = `Shift operations completed with a ${passed}/${total} compliance score, reaching an average audited log quality index of ${Math.round(avg)}/100 across packaging lines.`;
        const sentence2 = ` High specificity details were verified on Line 3 Kraft Inspection and Line 5 Adhesive Flow calibrators, both supported by visual evidence files.`;
        
        let sentence3 = "";
        let sentence4 = "";
        if (flaggedCount > 0) {
          sentence3 = `However, ${flaggedCount} log entry flagged a critical quality alert due to insufficient technical granularity or unauthorized submission velocity.`;
          sentence4 = `Action Item: Incoming Shift Supervisors must carry out immediate physical audits on Line 1 with the assigned worker before beginning the next packaging run.`;
        } else {
          sentence3 = "No critical quality anomalies, speed-violations, or copy-paste alerts were triggered during this shift.";
          sentence4 = "Action Item: Recommend clearing Pallet Bay 4 and proceeding with the scheduled biological filter maintenance routine.";
        }
        
        briefingText = `${sentence1} ${sentence2} ${sentence3} ${sentence4}`;
      }

      setIsGeneratingBriefing(false);
      let charIdx = 0;
      const typeInterval = setInterval(() => {
        if (charIdx < briefingText.length) {
          setBriefing(briefingText.slice(0, charIdx + 2));
          charIdx += 2;
        } else {
          clearInterval(typeInterval);
        }
      }, 8);
    };
  };

  const copyBriefingToClipboard = () => {
    navigator.clipboard.writeText(briefing);
    setCopiedBriefing(true);
    setTimeout(() => setCopiedBriefing(false), 2000);
  };

  // Metrics Calculations
  const totalSubmissions = logsFeed.length;
  const flaggedLogs = logsFeed.filter(l => l.is_flagged);
  const flaggedCount = flaggedLogs.length;
  const verifiedCount = totalSubmissions - flaggedCount;
  
  const complianceRate = totalSubmissions > 0 
    ? Math.round((verifiedCount / totalSubmissions) * 100) 
    : 100;

  const averageScore = totalSubmissions > 0
    ? Math.round(logsFeed.reduce((acc, curr) => acc + curr.score, 0) / totalSubmissions)
    : 0;

  const getShiftHealth = (avg: number) => {
    if (avg >= 85) return { text: "Optimal", color: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20" };
    if (avg >= 70) return { text: "Stable", color: "text-emerald-400 bg-emerald-400/10 border-emerald-400/20" };
    if (avg >= 50) return { text: "Needs Attention", color: "text-warning bg-warning/10 border-warning/20" };
    return { text: "Critical Alert", color: "text-destructive bg-destructive/10 border-destructive/20" };
  };

  const shiftHealth = getShiftHealth(averageScore);

  // Filters logic
  const filteredLogs = logsFeed.filter((log) => {
    const searchLower = searchQuery.toLowerCase();
    const matchesSearch = 
      log.worker_log.toLowerCase().includes(searchLower) || 
      log.task_description.toLowerCase().includes(searchLower);

    if (!matchesSearch) return false;

    if (activeFilter === "flagged") return log.is_flagged;
    if (activeFilter === "verified") return !log.is_flagged;
    return true;
  });

  return (
    <div className="flex flex-col min-h-screen bg-zinc-950 text-zinc-100">
      
      {/* Navigation Headers (Renders for active sessions) */}
      {currentRole !== "guest" && (
        <header className="sticky top-0 z-50 flex items-center justify-between px-6 py-4 border-b border-zinc-900 bg-zinc-950/80 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 shadow-lg shadow-emerald-500/10">
              <RotateCw className="w-5 h-5 text-zinc-950 animate-spin-slow" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-zinc-50">
                  Work<span className="text-primary">Flow</span>
                </h1>
                <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-zinc-900 text-zinc-400 border border-zinc-800">
                  Plato packaging
                </span>
              </div>
              <p className="text-xs text-zinc-400">AI Task Auditing & Quality Verification</p>
            </div>
          </div>

          {/* Active Session Info */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3 px-4 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs">
              <User className="w-4 h-4 text-emerald-400 shrink-0" />
              <div>
                <span className="text-zinc-500">Session:</span>{" "}
                <span className="font-bold text-zinc-200">
                  {currentRole === "worker" 
                    ? "Ashwith (Operator Line 3)" 
                    : currentRole === "manager" 
                    ? "Ops Supervisor (Manager)" 
                    : "Demo Split Arena"}
                </span>
              </div>
            </div>

            <button
              onClick={handleSignOut}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 transition-all hover:text-red-400 active:scale-95 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </header>
      )}

      {/* ---------------------------------------------------------------------------
         Authentication Login Portal (Guest Screen)
         --------------------------------------------------------------------------- */}
      {currentRole === "guest" && renderLoginPortal()}

      {/* ---------------------------------------------------------------------------
         Worker Dashboard Console
         --------------------------------------------------------------------------- */}
      {currentRole === "worker" && renderWorkerDashboard()}

      {/* ---------------------------------------------------------------------------
         Manager Dashboard Console
         --------------------------------------------------------------------------- */}
      {currentRole === "manager" && (
        <main className="flex-1 w-full max-w-6xl mx-auto p-6 space-y-6">
          {renderManagerDashboard()}
        </main>
      )}

      {/* ---------------------------------------------------------------------------
         Presentation Demo Arena (Split Screen)
         --------------------------------------------------------------------------- */}
      {currentRole === "arena" && (
        <main className="flex-1 w-full max-w-8xl mx-auto p-6">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
            {/* Left: Mobile Operator */}
            <div className="xl:col-span-5 flex flex-col items-center">
              <div className="w-full max-w-[420px] bg-zinc-950 p-2 rounded-[52px] border-[12px] border-zinc-800 shadow-2xl relative mobile-device-glow">
                <div className="absolute top-4 left-1/2 -translate-x-1/2 w-32 h-6 bg-zinc-800 rounded-full z-20 flex items-center justify-center">
                  <div className="w-12 h-1 bg-zinc-900 rounded-full mr-2"></div>
                  <div className="w-2.5 h-2.5 bg-zinc-900 rounded-full"></div>
                </div>
                <div className="bg-zinc-950 rounded-[40px] overflow-hidden border border-zinc-900 flex flex-col text-zinc-100 min-h-[740px]">
                  {renderWorkerConsole()}
                </div>
              </div>
              <p className="mt-4 text-xs text-zinc-500 text-center max-w-[340px]">
                Submit logs inside this simulated mobile screen to trigger live AI evaluation on the dashboard feed.
              </p>
            </div>

            {/* Right: Dashboard logs */}
            <div className="xl:col-span-7 space-y-6">
              {renderManagerDashboard()}
            </div>
          </div>
        </main>
      )}

      {/* Footer */}
      <footer className="py-6 border-t border-zinc-900 bg-zinc-950/60 mt-12 text-center text-xs text-zinc-600">
        <p>© 2026 WorkFlow Platform for Plato Manufacturing. Designed for Hackathon presentation.</p>
      </footer>
    </div>
  );

  // ---------------------------------------------------------------------------
  // View 1: Auth Portal Rendering
  // ---------------------------------------------------------------------------

  function renderLoginPortal() {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 bg-radial from-zinc-900/50 to-zinc-950">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center glass-panel rounded-3xl overflow-hidden shadow-2xl border-zinc-800/80">
          
          {/* Left Branding Side */}
          <div className="lg:col-span-5 bg-gradient-to-br from-emerald-950/80 to-zinc-900 p-8 lg:p-10 flex flex-col justify-between h-full min-h-[460px] border-r border-zinc-800/40 relative">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.06),transparent_50%)]"></div>
            
            <div className="space-y-4 relative">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 shadow-xl shadow-emerald-500/10">
                  <RotateCw className="w-6 h-6 text-zinc-950 animate-spin-slow" />
                </div>
                <div>
                  <h1 className="text-2xl font-black tracking-tight font-sans">
                    Work<span className="text-primary">Flow</span>
                  </h1>
                  <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    Plato packaging
                  </span>
                </div>
              </div>

              <h2 className="text-xl font-bold tracking-tight text-zinc-100 leading-tight pt-4">
                Verifiable Quality & Shift Log Accountability Engine
              </h2>
              <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                Welcome to the Plato Operations Portal. Our platform uses advanced semantic AI quality managers to audit daily operator shift reports against physical target metrics, nozzle calibrations, and velocity safety logs.
              </p>
            </div>

            <div className="space-y-3 relative pt-8 lg:pt-0">
              <div className="p-3 rounded-2xl bg-zinc-900/80 border border-zinc-800/80 flex items-center gap-3">
                <Database className="w-5 h-5 text-emerald-400 shrink-0" />
                <div className="text-[11px]">
                  <span className="text-zinc-500 font-semibold block uppercase tracking-wider">Storage Node</span>
                  <span className="text-zinc-300 font-medium">Supabase / Thread-Safe Cache active</span>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-zinc-900/80 border border-zinc-800/80 flex items-center gap-3">
                <Cpu className="w-5 h-5 text-emerald-400 shrink-0" />
                <div className="text-[11px]">
                  <span className="text-zinc-500 font-semibold block uppercase tracking-wider">AI Audit Engine</span>
                  <span className="text-zinc-300 font-medium">Groq Llama-3-70B verification</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Credentials Form */}
          <div className="lg:col-span-7 p-8 lg:p-10 space-y-6 flex flex-col justify-center">
            <div>
              <h3 className="text-lg font-bold tracking-tight text-zinc-50">
                Enterprise Auth Sign-In
              </h3>
              <p className="text-xs text-zinc-400">Enter shift credentials below to launch your workspace dashboard.</p>
            </div>

            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold tracking-wider text-zinc-400">
                  Email Address
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="operator.line3@plato.com"
                    className="w-full bg-zinc-900/80 border border-zinc-800 text-xs rounded-xl py-3 pl-10 pr-4 text-zinc-100 focus:outline-none focus:ring-1 focus:ring-emerald-500/50 placeholder-zinc-600 transition-all"
                  />
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold tracking-wider text-zinc-400">
                  Access Password
                </label>
                <div className="relative">
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-zinc-900/80 border border-zinc-800 text-xs rounded-xl py-3 pl-10 pr-4 text-zinc-100 focus:outline-none focus:ring-1 focus:ring-emerald-500/50 placeholder-zinc-600 transition-all"
                  />
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                </div>
              </div>

              {loginError && (
                <div className="flex items-center gap-2 p-3 text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl leading-tight">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{loginError}</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3 px-6 bg-emerald-500 hover:bg-emerald-400 border border-emerald-400 text-zinc-950 font-bold rounded-xl text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/5 cursor-pointer"
              >
                <span>Authorize Credentials</span>
                <ArrowRight className="w-4 h-4 text-zinc-950" />
              </button>
            </form>

            {/* Quick Access presentation accelerator */}
            <div className="relative pt-6 border-t border-zinc-900/80">
              <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-zinc-950 px-3 text-[10px] text-zinc-500 font-bold uppercase tracking-wider">
                Demo Access Ports
              </span>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <button
                  onClick={() => handleQuickLogin("worker")}
                  className="flex flex-col items-center justify-center p-3 rounded-xl bg-zinc-900/50 hover:bg-zinc-900 border border-zinc-800 hover:border-emerald-500/30 text-zinc-300 transition-all group cursor-pointer"
                >
                  <Smartphone className="w-5 h-5 text-emerald-400 mb-1 group-hover:scale-105 transition-transform" />
                  <span className="text-[10px] font-bold">Shift Operator</span>
                  <span className="text-[8px] text-zinc-500">Submit Log Tickets</span>
                </button>

                <button
                  onClick={() => handleQuickLogin("manager")}
                  className="flex flex-col items-center justify-center p-3 rounded-xl bg-zinc-900/50 hover:bg-zinc-900 border border-zinc-800 hover:border-blue-500/30 text-zinc-300 transition-all group cursor-pointer"
                >
                  <Monitor className="w-5 h-5 text-blue-400 mb-1 group-hover:scale-105 transition-transform" />
                  <span className="text-[10px] font-bold">Shift Manager</span>
                  <span className="text-[8px] text-zinc-500">Audit Feed & Briefing</span>
                </button>

                <button
                  onClick={() => handleQuickLogin("arena")}
                  className="flex flex-col items-center justify-center p-3 rounded-xl bg-gradient-to-br from-zinc-900 to-zinc-950 hover:from-zinc-900 hover:to-zinc-900 border border-zinc-800 hover:border-purple-500/30 text-zinc-300 transition-all group cursor-pointer"
                >
                  <Columns className="w-5 h-5 text-purple-400 mb-1 group-hover:scale-105 transition-transform" />
                  <span className="text-[10px] font-bold">Split Arena</span>
                  <span className="text-[8px] text-zinc-500">Perfect Presentation</span>
                </button>
              </div>
            </div>

          </div>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // View 2: Worker Dashboard
  // ---------------------------------------------------------------------------

  function renderWorkerDashboard() {
    const activeTicket = workerTickets.find(t => t.id === activeTicketId) || workerTickets[0];
    
    return (
      <main className="flex-1 w-full max-w-6xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column: Worker Ticket Board */}
        <div className="lg:col-span-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
              <Ticket className="w-4 h-4 text-emerald-500" />
              Shift Task Tickets
            </h2>
            <span className="text-[10px] font-mono bg-zinc-900 border border-zinc-800 text-zinc-400 px-2 py-0.5 rounded-md">
              {workerTickets.length} Total
            </span>
          </div>

          <div className="space-y-3">
            {workerTickets.map((ticket) => {
              const isActive = ticket.id === activeTicketId;
              let statusBadge = "bg-zinc-900 text-zinc-500 border-zinc-800";
              let statusText = "Pending Log";
              
              if (ticket.status === "verified") {
                statusBadge = "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
                statusText = "Verified";
              } else if (ticket.status === "flagged") {
                statusBadge = "bg-red-500/10 text-red-400 border-red-500/20";
                statusText = "Flagged";
              }

              return (
                <button
                  key={ticket.id}
                  onClick={() => handleTicketSelect(ticket.id)}
                  className={`w-full text-left p-4 rounded-2xl border transition-all flex flex-col gap-2 cursor-pointer ${
                    isActive 
                      ? "bg-zinc-900 border-emerald-500/30 shadow-md shadow-emerald-500/[0.01]" 
                      : "bg-zinc-900/40 border-zinc-800 hover:border-zinc-700"
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-zinc-500 font-bold">{ticket.id}</span>
                    <span className={`px-2 py-0.5 rounded border text-[9px] uppercase tracking-wider font-bold ${statusBadge}`}>
                      {statusText}
                    </span>
                  </div>

                  <h3 className={`text-xs font-bold leading-tight ${isActive ? "text-zinc-50" : "text-zinc-300"}`}>
                    {ticket.title}
                  </h3>
                  
                  <p className="text-[11px] text-zinc-500 italic line-clamp-2 leading-relaxed">
                    {ticket.description}
                  </p>

                  {ticket.score !== null && (
                    <div className="flex items-center justify-between pt-2 border-t border-zinc-900 text-[10px] text-zinc-400">
                      <span>AI Verification Score:</span>
                      <strong className={ticket.status === "verified" ? "text-emerald-400" : "text-red-400"}>
                        {ticket.score}/100
                      </strong>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: Ticket workspace submission */}
        <div className="lg:col-span-8 bg-zinc-950 p-6 rounded-3xl border border-zinc-900 shadow-xl space-y-4">
          <div className="border-b border-zinc-900 pb-4 flex justify-between items-center">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">{activeTicket.id} WORKSPACE</span>
                <span className="text-zinc-800">•</span>
                <span className="text-xs font-bold text-emerald-400 uppercase tracking-wide">
                  {activeTicket.status === "pending" ? "Awaiting Operator Log" : `Log Audited (${activeTicket.status})`}
                </span>
              </div>
              <h2 className="text-lg font-bold text-zinc-50 pt-0.5">{activeTicket.title}</h2>
            </div>
            
            <div className="text-[11px] font-mono text-zinc-500">
              Active Shift Operators
            </div>
          </div>

          <div className="bg-zinc-900/40 border border-zinc-800/80 p-4 rounded-2xl space-y-2">
            <h4 className="text-[10px] uppercase font-bold tracking-wider text-zinc-400 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-emerald-400" />
              Target Compliance Directives
            </h4>
            <p className="text-xs text-zinc-400 italic leading-relaxed">
              "{activeTicket.description}"
            </p>
          </div>

          {/* Form container */}
          <form onSubmit={handleLogSubmit} className="space-y-4">
            
            <div className="space-y-1.5 flex flex-col">
              <div className="flex justify-between items-center">
                <label className="text-[10px] uppercase tracking-wider text-zinc-400 font-bold">
                  Operator Log Statement
                </label>
                <span className="text-[10px] text-zinc-500 font-mono">
                  {workerLog.split(/\s+/).filter(Boolean).length} words / 50 min
                </span>
              </div>
              
              <textarea
                value={workerLog}
                onChange={(e) => setWorkerLog(e.target.value)}
                placeholder="Include verifiable quantities, nozzles counts, Line defects, or C temps..."
                className="w-full min-h-[160px] rounded-2xl bg-zinc-900 border border-zinc-800/80 text-xs p-4 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-1 focus:ring-emerald-500/50 resize-none transition-all leading-relaxed"
                required
              />
            </div>

            {/* Velocity Visualizer */}
            <div className="p-3.5 rounded-2xl bg-zinc-900/40 border border-zinc-800/40 text-xs space-y-2">
              <div className="flex justify-between items-center text-[10px]">
                <span className="text-zinc-500 uppercase tracking-wider font-semibold">Shift Safety Velocity</span>
                <span className={`font-mono font-bold ${timeSinceOpen >= 5 ? "text-emerald-400" : "text-amber-500 animate-pulse"}`}>
                  {timeSinceOpen >= 5 ? "WINDOW SECURED" : `${5 - timeSinceOpen}s Warning`}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-zinc-950 overflow-hidden border border-zinc-900">
                <div 
                  className={`h-full transition-all duration-1000 ${
                    timeSinceOpen >= 5 ? "bg-emerald-500" : "bg-gradient-to-r from-amber-500 to-yellow-400"
                  }`}
                  style={{ width: `${Math.min((timeSinceOpen / 5) * 100, 100)}%` }}
                ></div>
              </div>
            </div>

            {/* Form actions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={toggleRecording}
                className={`flex items-center justify-center gap-2 p-3.5 rounded-2xl text-xs font-semibold transition-all border cursor-pointer ${
                  isRecording 
                    ? "bg-red-500 text-zinc-950 border-red-400 font-bold shadow-lg shadow-red-500/10" 
                    : "bg-zinc-900 hover:bg-zinc-800 border-zinc-800 text-zinc-300"
                }`}
              >
                {isRecording ? (
                  <>
                    <div className="flex items-end gap-0.5 h-4 px-1">
                      <div className="w-0.5 bg-zinc-950 animate-wave-1 rounded-full"></div>
                      <div className="w-0.5 bg-zinc-950 animate-wave-2 rounded-full"></div>
                      <div className="w-0.5 bg-zinc-950 animate-wave-3 rounded-full"></div>
                    </div>
                    <span>Recording ({secondsRecording}s) - Click to Stop</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-4 h-4 text-emerald-400" />
                    <span>STT Voice Log Simulator</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setImageAttached(!imageAttached)}
                className={`flex items-center justify-center gap-2 p-3.5 rounded-2xl text-xs font-semibold transition-all border cursor-pointer ${
                  imageAttached 
                    ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" 
                    : "bg-zinc-900 hover:bg-zinc-800 border-zinc-800 text-zinc-400"
                }`}
              >
                <ImageIcon className={`w-4 h-4 ${imageAttached ? "text-emerald-400" : "text-zinc-500"}`} />
                <span>{imageAttached ? "Photo Attached" : "Attach Photographic Proof"}</span>
              </button>
            </div>

            {imageAttached && (
              <div className="relative rounded-2xl overflow-hidden border border-zinc-800 h-32 bg-zinc-900">
                <img 
                  src="/images/eco_packaging.png" 
                  alt="Product stack"
                  className="w-full h-full object-cover opacity-80"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-transparent to-transparent flex items-end p-3">
                  <span className="text-[9px] text-emerald-400 bg-zinc-950/90 border border-emerald-500/25 px-2 py-0.5 rounded-lg flex items-center gap-1 font-mono font-bold uppercase">
                    <CheckCircle className="w-3 h-3 text-emerald-400" />
                    Visual Verification stack verified
                  </span>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={!workerLog.trim() || isEvaluating}
              className={`w-full py-4 rounded-2xl font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 border shadow-lg cursor-pointer ${
                !workerLog.trim() || isEvaluating
                  ? "bg-zinc-900 text-zinc-600 border-zinc-800 cursor-not-allowed"
                  : "bg-emerald-500 hover:bg-emerald-400 border-emerald-400 text-zinc-950 active:scale-[0.99]"
              }`}
            >
              {isEvaluating ? (
                <>
                  <Cpu className="w-4 h-4 animate-spin text-zinc-950" />
                  <span>AI Semantic auditor analysis...</span>
                </>
              ) : (
                <>
                  <span>Submit Log for AI Quality Check</span>
                  <ArrowRight className="w-4 h-4 text-zinc-950" />
                </>
              )}
            </button>
          </form>

          {/* AI Auditor Feedback inside ticket workspace */}
          {lastWorkerResult && (
            <div className={`p-4 rounded-2xl border transition-all ${
              lastWorkerResult.is_flagged 
                ? "bg-red-500/10 border-red-500/20 text-red-200" 
                : "bg-emerald-500/10 border-emerald-500/20 text-emerald-200"
            }`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[9px] uppercase font-bold tracking-wider font-mono">
                  Verification Quality Check
                </span>
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] font-mono font-black px-2 py-0.5 rounded-md ${
                    lastWorkerResult.is_flagged
                      ? "bg-red-500/20 text-red-400 border border-red-500/25"
                      : "bg-emerald-500/20 text-emerald-400 border border-emerald-500/25"
                  }`}>
                    Quality Rating: {lastWorkerResult.score}/100
                  </span>
                </div>
              </div>
              
              <p className="text-xs font-bold leading-relaxed mb-1 flex items-center gap-1.5">
                {lastWorkerResult.is_flagged ? (
                  <>
                    <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
                    <span>Auditor Status: FLAG - Manager Review Requested</span>
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>Auditor Status: VERIFIED - Shift Log Approved</span>
                  </>
                )}
              </p>
              
              <p className="text-[11px] text-zinc-400 leading-relaxed pt-1 border-t border-zinc-900/60 mt-1">
                <strong className="text-zinc-300 font-bold">AI Rationale:</strong> {lastWorkerResult.rationale}
              </p>
            </div>
          )}

        </div>
      </main>
    );
  }

  // ---------------------------------------------------------------------------
  // View 3: Mobile View Render
  // ---------------------------------------------------------------------------

  function renderWorkerConsole() {
    return (
      <div className="flex flex-col flex-1 px-5 pt-10 pb-6 overflow-y-auto">
        <div className="flex justify-between items-center text-[11px] text-zinc-500 font-mono mb-4 px-1">
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>LINE {selectedTask.id === "t1" ? "3" : selectedTask.id === "t2" ? "1" : selectedTask.id === "t3" ? "5" : "2"} OPERATOR</span>
          </div>
          <span>UTC {new Date().toISOString().slice(11, 16)}</span>
        </div>

        <div className="mb-4">
          <label className="text-[11px] uppercase tracking-wider text-zinc-400 font-bold block mb-1">
            Select Assigned Task
          </label>
          <div className="relative">
            <select
              value={selectedTask.id}
              onChange={(e) => handleTaskChange(e.target.value)}
              className="w-full text-sm font-semibold rounded-xl bg-zinc-900 border border-zinc-800/80 text-zinc-100 py-3 px-4 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 appearance-none transition-all cursor-pointer"
            >
              {tasks.map((task) => (
                <option key={task.id} value={task.id}>
                  {task.title}
                </option>
              ))}
            </select>
            <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-zinc-500">
              <SlidersHorizontal className="w-4 h-4" />
            </div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/60 mb-5 text-xs relative overflow-hidden">
          <div className="absolute top-0 right-0 bg-primary/10 text-primary px-2.5 py-0.5 rounded-bl-xl font-mono text-[9px] uppercase tracking-wider">
            Active Assignment
          </div>
          <h3 className="font-bold text-zinc-200 mb-1 flex items-center gap-1.5 mt-1">
            <FileText className="w-3.5 h-3.5 text-emerald-500" />
            {selectedTask.title}
          </h3>
          <p className="text-zinc-400 leading-relaxed italic">{selectedTask.description}</p>
        </div>

        <form onSubmit={handleLogSubmit} className="flex-1 flex flex-col space-y-4">
          <div className="relative flex-1 flex flex-col min-h-[140px]">
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-[11px] uppercase tracking-wider text-zinc-400 font-bold block">
                Describe Shift Output
              </label>
              <span className="text-[10px] text-zinc-500 font-mono">
                {workerLog.split(/\s+/).filter(Boolean).length} words
              </span>
            </div>
            
            <textarea
              value={workerLog}
              onChange={(e) => setWorkerLog(e.target.value)}
              placeholder="Provide verifiable physical details (e.g. quantity, temperature, line defects, machine numbers)..."
              className="w-full flex-1 rounded-2xl bg-zinc-900 border border-zinc-800/80 text-sm p-4 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 resize-none transition-all leading-relaxed"
              required
            />
          </div>

          <div className="p-3 rounded-2xl bg-zinc-900/40 border border-zinc-800/40 text-xs space-y-2">
            <div className="flex justify-between items-center text-[10px]">
              <span className="text-zinc-500 uppercase tracking-wider font-semibold">Pre-AI Velocity Check</span>
              <span className={`font-mono font-bold ${timeSinceOpen >= 5 ? "text-emerald-400" : "text-amber-500 animate-pulse"}`}>
                {timeSinceOpen >= 5 ? "Secured" : `${5 - timeSinceOpen}s Warning`}
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-zinc-950 overflow-hidden border border-zinc-900">
              <div 
                className={`h-full transition-all duration-1000 ${
                  timeSinceOpen >= 5 ? "bg-emerald-500" : "bg-gradient-to-r from-amber-500 to-yellow-400"
                }`}
                style={{ width: `${Math.min((timeSinceOpen / 5) * 100, 100)}%` }}
              ></div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={toggleRecording}
              className={`flex items-center justify-center gap-2 p-3.5 rounded-2xl text-xs font-semibold transition-all border cursor-pointer ${
                isRecording 
                  ? "bg-red-500 text-zinc-950 border-red-400 font-bold shadow-lg shadow-red-500/15" 
                  : "bg-zinc-900 hover:bg-zinc-800 border-zinc-800 text-zinc-300"
              }`}
            >
              {isRecording ? (
                <>
                  <div className="flex items-end gap-0.5 h-5 px-1.5">
                    <div className="w-0.5 bg-zinc-950 animate-wave-1 rounded-full"></div>
                    <div className="w-0.5 bg-zinc-950 animate-wave-2 rounded-full"></div>
                    <div className="w-0.5 bg-zinc-950 animate-wave-3 rounded-full"></div>
                  </div>
                  <span>{secondsRecording}s (Stop)</span>
                </>
              ) : (
                <>
                  <Mic className="w-4 h-4 text-emerald-500" />
                  <span>Voice Log STT</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setImageAttached(!imageAttached)}
              className={`flex items-center justify-center gap-2 p-3.5 rounded-2xl text-xs font-semibold transition-all border cursor-pointer ${
                imageAttached 
                  ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40" 
                  : "bg-zinc-900 hover:bg-zinc-800 border-zinc-800 text-zinc-400"
              }`}
            >
              <ImageIcon className={`w-4 h-4 ${imageAttached ? "text-emerald-400" : "text-zinc-500"}`} />
              <span>{imageAttached ? "Evidence Attached" : "Attach Evidence"}</span>
            </button>
          </div>

          {imageAttached && (
            <div className="relative rounded-2xl overflow-hidden border border-zinc-800 h-28 group bg-zinc-900">
              <img 
                src="/images/eco_packaging.png" 
                alt="Product evidence mockup"
                className="w-full h-full object-cover opacity-80"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/20 to-transparent flex items-end p-2.5">
                <span className="text-[10px] text-emerald-400 bg-zinc-950/90 border border-emerald-500/20 px-2 py-0.5 rounded-lg flex items-center gap-1 font-semibold">
                  <CheckCircle className="w-3 h-3 text-emerald-400" />
                  Visual check: Plato Kraft stack verified
                </span>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={!workerLog.trim() || isEvaluating}
            className={`w-full py-4 px-6 rounded-2xl font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 border shadow-lg shadow-emerald-500/5 cursor-pointer ${
              !workerLog.trim() || isEvaluating
                ? "bg-zinc-900 text-zinc-600 border-zinc-800 cursor-not-allowed"
                : "bg-emerald-500 hover:bg-emerald-400 border-emerald-400 text-zinc-950 font-bold active:scale-[0.98]"
            }`}
          >
            {isEvaluating ? (
              <>
                <Cpu className="w-4 h-4 animate-spin text-zinc-950" />
                <span>Running AI Audit Engine...</span>
              </>
            ) : (
              <>
                <span>Submit to AI Quality Manager</span>
                <ArrowRight className="w-4 h-4 text-zinc-950" />
              </>
            )}
          </button>
        </form>

        {lastWorkerResult && (
          <div className={`mt-5 p-4 rounded-2xl border transition-all ${
            lastWorkerResult.is_flagged 
              ? "bg-red-500/10 border-red-500/30 text-red-200" 
              : "bg-emerald-500/10 border-emerald-500/30 text-emerald-200"
          }`}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] uppercase font-bold tracking-wider font-mono">
                Verification Report
              </span>
              <div className="flex items-center gap-1.5">
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  lastWorkerResult.is_flagged
                    ? "bg-red-500/20 text-red-400 border border-red-500/30"
                    : "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                }`}>
                  Score: {lastWorkerResult.score}/100
                </span>
              </div>
            </div>
            
            <p className="text-xs font-semibold leading-relaxed mb-1">
              Status: {lastWorkerResult.is_flagged ? "Flagged for Manager Review" : "Quality Verified"}
            </p>
            <p className="text-[11px] text-zinc-400 leading-relaxed">
              <strong className="text-zinc-300">AI Rationale:</strong> {lastWorkerResult.rationale}
            </p>
          </div>
        )}

      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // View 4: Manager Control Panel Rendering
  // ---------------------------------------------------------------------------

  function renderManagerDashboard() {
    return (
      <div className="space-y-6">
        
        {/* Dashboard Title & Stats Section */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight font-sans">
              Manager Control Center
            </h2>
            <p className="text-sm text-zinc-400">Shift Accountability & Auditing Feed</p>
          </div>

          <div className="flex items-center gap-3">
            {/* Header Reset */}
            {currentRole === "arena" && (
              <button
                onClick={() => setCurrentRole("guest")}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-200 transition-all active:scale-95 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Return to Login</span>
              </button>
            )}

            <button
              onClick={() => {
                setLogsFeed(FALLBACK_LOGS);
                setBriefing("");
                setLastWorkerResult(null);
                // Reset worker tickets back to pending
                setWorkerTickets(prev => prev.map(t => ({...t, status: "pending", score: null, rationale: null})));
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-200 transition-all active:scale-95 cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>Reset Shift Database</span>
            </button>
          </div>
        </div>

        {/* Dashboard Metric Cards Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* Card 1: Shift Compliance */}
          <div className="p-4 rounded-2xl glass-panel relative overflow-hidden flex flex-col justify-between h-[120px]">
            <div className="flex justify-between items-start">
              <span className="text-[11px] uppercase tracking-wider text-zinc-400 font-bold">
                Shift Compliance
              </span>
              <CheckCircle className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="flex items-end justify-between">
              <div>
                <span className="text-3xl font-extrabold tracking-tight">
                  {complianceRate}%
                </span>
                <span className="text-[10px] text-zinc-400 block mt-0.5">Verified Logs</span>
              </div>
              
              {/* Micro visual indicator */}
              <div className="relative w-11 h-11 flex items-center justify-center select-none">
                <svg className="w-12 h-12 transform -rotate-90">
                  <circle cx="24" cy="24" r="18" className="stroke-zinc-800" strokeWidth="3" fill="transparent" />
                  <circle 
                    cx="24" 
                    cy="24" 
                    r="18" 
                    className="stroke-emerald-500" 
                    strokeWidth="3.5" 
                    fill="transparent"
                    strokeDasharray={2 * Math.PI * 18}
                    strokeDashoffset={2 * Math.PI * 18 * (1 - complianceRate / 100)}
                    strokeLinecap="round"
                  />
                </svg>
                <span className="absolute text-[9px] font-bold text-emerald-400 font-mono">
                  {verifiedCount}/{totalSubmissions}
                </span>
              </div>
            </div>
          </div>

          {/* Card 2: Flagged Alert Counters */}
          <div className={`p-4 rounded-2xl relative overflow-hidden flex flex-col justify-between h-[120px] transition-all border ${
            flaggedCount > 0 
              ? "bg-red-500/5 border-red-500/20" 
              : "glass-panel"
          }`}>
            <div className="flex justify-between items-start">
              <span className="text-[11px] uppercase tracking-wider text-zinc-400 font-bold">
                Flagged Review Required
              </span>
              <AlertTriangle className={`w-4 h-4 ${flaggedCount > 0 ? "text-red-500 animate-pulse" : "text-zinc-500"}`} />
            </div>
            <div>
              <span className={`text-3xl font-extrabold tracking-tight ${flaggedCount > 0 ? "text-red-500" : "text-zinc-50"}`}>
                {flaggedCount}
              </span>
              <span className="text-[10px] text-zinc-400 block mt-0.5">
                {flaggedCount > 0 ? "⚠️ Immediate Floor Action Required" : "No active warnings"}
              </span>
            </div>
            {flaggedCount > 0 && (
              <div className="absolute top-0 right-0 w-16 h-16 bg-red-500/5 rounded-full blur-xl pointer-events-none"></div>
            )}
          </div>

          {/* Card 3: Total Submissions */}
          <div className="p-4 rounded-2xl glass-panel relative overflow-hidden flex flex-col justify-between h-[120px]">
            <div className="flex justify-between items-start">
              <span className="text-[11px] uppercase tracking-wider text-zinc-400 font-bold">
                Total Submissions
              </span>
              <FileText className="w-4 h-4 text-zinc-400" />
            </div>
            <div>
              <span className="text-3xl font-extrabold tracking-tight">
                {totalSubmissions}
              </span>
              <span className="text-[10px] text-zinc-400 block mt-0.5">Shift Log Entries Recorded</span>
            </div>
          </div>

          {/* Card 4: Quality Score */}
          <div className="p-4 rounded-2xl glass-panel relative overflow-hidden flex flex-col justify-between h-[120px]">
            <div className="flex justify-between items-start">
              <span className="text-[11px] uppercase tracking-wider text-zinc-400 font-bold">
                Avg Audit Score
              </span>
              <TrendingUp className="w-4 h-4 text-primary" />
            </div>
            <div className="flex items-end justify-between">
              <div>
                <span className="text-3xl font-extrabold tracking-tight">
                  {averageScore}
                </span>
                <span className="text-[10px] text-zinc-400 block mt-0.5">Verification Rating</span>
              </div>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${shiftHealth.color} font-mono`}>
                {shiftHealth.text}
              </span>
            </div>
          </div>

        </div>

        {/* AI Shift Briefing Card */}
        <div className="p-6 rounded-2xl glass-panel border-zinc-800/80 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-3 text-zinc-500 pointer-events-none">
            <Cpu className="w-20 h-20 opacity-[0.03] text-emerald-500 animate-spin-slow" />
          </div>

          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 mb-4">
            <div className="flex items-center gap-3">
              <div className="relative flex-shrink-0">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-emerald-500/20 to-teal-500/20 border border-emerald-500/30 flex items-center justify-center">
                  <Sparkles className="w-6 h-6 text-emerald-400 animate-sparkles" />
                </div>
                <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-zinc-950"></span>
              </div>
              <div>
                <h3 className="text-sm font-bold tracking-tight text-zinc-50 flex items-center gap-1.5">
                  Operations Director AI Persona
                </h3>
                <p className="text-xs text-zinc-400">Shift Summary Narrator & Synthesis Engine</p>
              </div>
            </div>

            <button
              onClick={handleGenerateBriefing}
              disabled={totalSubmissions === 0 || isGeneratingBriefing}
              className={`px-5 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 border shadow-md cursor-pointer ${
                totalSubmissions === 0 || isGeneratingBriefing
                  ? "bg-zinc-900 text-zinc-600 border-zinc-800 cursor-not-allowed"
                  : "bg-emerald-500 hover:bg-emerald-400 border-emerald-400 text-zinc-950 active:scale-95"
              }`}
            >
              {isGeneratingBriefing ? (
                <>
                  <RotateCw className="w-4 h-4 animate-spin text-zinc-950" />
                  <span>Synthesizing Shift Briefing...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-zinc-950" />
                  <span>Compile Shift Briefing</span>
                </>
              )}
            </button>
          </div>

          {isGeneratingBriefing && (
            <div className="p-4 rounded-xl bg-zinc-950/80 border border-zinc-900/40 font-mono text-[11px] text-emerald-400 space-y-1">
              {briefingTerminalText.map((txt, index) => (
                <div key={index} className="flex items-center gap-1.5 leading-relaxed">
                  <span className="text-emerald-500">✓</span>
                  <span>{txt}</span>
                </div>
              ))}
              <div className="flex items-center gap-1.5">
                <span className="text-emerald-500 animate-pulse">❯</span>
                <span className="animate-pulse">compiling narrative brief...</span>
              </div>
            </div>
          )}

          {briefing && !isGeneratingBriefing && (
            <div className="p-5 rounded-xl bg-gradient-to-tr from-emerald-500/[0.03] to-transparent border border-emerald-500/25 relative">
              <div className="flex justify-between items-start mb-2.5">
                <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-md border border-emerald-500/15">
                  AI Synthesized Shift Brief
                </span>
                <button
                  onClick={copyBriefingToClipboard}
                  className="flex items-center gap-1 text-[10px] font-semibold text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
                >
                  {copiedBriefing ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-400">Copied!</span>
                    </>
                  ) : (
                    <>
                      <ClipboardCheck className="w-3.5 h-3.5" />
                      <span>Copy Briefing</span>
                    </>
                  )}
                </button>
              </div>
              
              <p className="text-xs leading-relaxed text-zinc-200 italic font-mono font-medium border-l-2 border-emerald-500 pl-4 py-1">
                "{briefing}"
              </p>
            </div>
          )}

          {!briefing && !isGeneratingBriefing && (
            <div className="p-5 rounded-xl bg-zinc-900/30 border border-zinc-800/40 text-center text-xs text-zinc-500 italic">
              Click the compile button above to synthesize shift logs into a 4-sentence operations summary brief.
            </div>
          )}

        </div>

        {/* Audited Logs Feed Workspace */}
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
            <h3 className="text-sm uppercase tracking-wider text-zinc-400 font-bold flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-emerald-500" />
              Verified Operations Feed
            </h3>

            <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
              
              {/* Search box */}
              <div className="relative w-full md:w-56">
                <input
                  type="text"
                  placeholder="Search logs..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-800 text-xs rounded-xl py-2 pl-8 pr-4 text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/50 transition-all"
                />
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
              </div>

              {/* Status Filters */}
              <div className="flex rounded-xl bg-zinc-900 border border-zinc-800 p-0.5">
                <button
                  onClick={() => setActiveFilter("all")}
                  className={`px-3 py-1.5 rounded-lg text-[10px] uppercase font-bold tracking-wider transition-all cursor-pointer ${
                    activeFilter === "all"
                      ? "bg-zinc-800 text-zinc-100"
                      : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  All Logs
                </button>
                <button
                  onClick={() => setActiveFilter("flagged")}
                  className={`px-3 py-1.5 rounded-lg text-[10px] uppercase font-bold tracking-wider transition-all cursor-pointer ${
                    activeFilter === "flagged"
                      ? "bg-red-500/10 text-red-400"
                      : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  Flagged
                </button>
                <button
                  onClick={() => setActiveFilter("verified")}
                  className={`px-3 py-1.5 rounded-lg text-[10px] uppercase font-bold tracking-wider transition-all cursor-pointer ${
                    activeFilter === "verified"
                      ? "bg-emerald-500/10 text-emerald-400"
                      : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  Verified
                </button>
              </div>

            </div>
          </div>

          <div className="space-y-4">
            {filteredLogs.length > 0 ? (
              filteredLogs.map((log) => {
                const elapsedSeconds = Math.round(log.time_taken_seconds || 0);
                const scoreColor = log.score >= 85 
                  ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" 
                  : log.score >= 50
                  ? "bg-amber-500/10 border-amber-500/20 text-amber-400"
                  : "bg-red-500/10 border-red-500/20 text-red-400";
                  
                return (
                  <div 
                    key={log.id} 
                    className={`rounded-2xl border transition-all ${
                      log.is_flagged 
                        ? "bg-red-500/[0.015] border-red-500/20 shadow-md shadow-red-500/[0.01]" 
                        : "bg-zinc-900/40 border-zinc-800/80"
                    }`}
                  >
                    
                    {/* Header */}
                    <div className="flex items-center justify-between px-5 py-3.5 border-b border-zinc-900">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-mono text-zinc-500 uppercase tracking-wider">
                            Line Operations
                          </span>
                          <span className="text-zinc-700 font-mono">•</span>
                          <span className="text-xs font-bold text-zinc-300">
                            {log.task_description.split(":")[0] || "Plato Line Shift"}
                          </span>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-mono font-bold px-2.5 py-0.5 rounded-full border ${scoreColor}`}>
                          AI Score: {log.score}/100
                        </span>
                        
                        {log.is_flagged && (
                          <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-red-400 bg-red-500/15 border border-red-500/20 px-2.5 py-0.5 rounded-lg animate-pulse">
                            <AlertTriangle className="w-3 h-3 text-red-500" />
                            Flagged
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Content */}
                    <div className="p-5 space-y-4">
                      
                      {/* Original Assignment Card */}
                      <div className="text-[11px] text-zinc-500 bg-zinc-950/60 p-3 rounded-xl border border-zinc-900 leading-relaxed italic">
                        <strong className="text-zinc-400 not-italic uppercase font-bold tracking-wide mr-1.5">Assigned:</strong>
                        "{log.task_description}"
                      </div>

                      {/* Worker Statement */}
                      <div className="space-y-1.5">
                        <h4 className="text-[11px] font-bold tracking-wider uppercase text-zinc-400 font-sans flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-zinc-500" />
                          Operator Shift Logs Report
                        </h4>
                        <p className="text-xs leading-relaxed text-zinc-300 font-mono">
                          {log.worker_log}
                        </p>
                      </div>

                      {/* Photo evidence thumbnail */}
                      {log.image_attached && (
                        <div className="flex items-center gap-3 bg-zinc-950/40 border border-zinc-900 p-2 rounded-xl max-w-sm">
                          <div className="w-12 h-12 rounded-lg overflow-hidden border border-zinc-800 bg-zinc-900 flex-shrink-0">
                            <img src="/images/eco_packaging.png" alt="Evidence Preview" className="w-full h-full object-cover opacity-75" />
                          </div>
                          <div>
                            <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/15 flex items-center gap-1 w-max">
                              <CheckCircle className="w-2.5 h-2.5 text-emerald-400" />
                              Visual Proof Validated
                            </span>
                            <span className="text-[9px] text-zinc-500 block mt-0.5">Plato-Packaging-Line3-Sample.png</span>
                          </div>
                        </div>
                      )}

                      {/* AI Callout Rationale */}
                      <div className={`p-4 rounded-xl border flex items-start gap-3 ${
                        log.is_flagged
                          ? "bg-red-500/[0.03] border-red-500/15"
                          : "bg-emerald-500/[0.02] border-emerald-500/15"
                      }`}>
                        <div className="p-1 rounded bg-zinc-950 border border-zinc-900 flex-shrink-0 mt-0.5">
                          <Cpu className={`w-3.5 h-3.5 ${log.is_flagged ? "text-red-400" : "text-emerald-400"}`} />
                        </div>
                        <div className="text-[11px] leading-relaxed">
                          <strong className={`font-bold block mb-0.5 uppercase tracking-wider ${
                            log.is_flagged ? "text-red-400" : "text-emerald-400"
                          }`}>
                            AI Semantic Auditor Evaluation
                          </strong>
                          <span className="text-zinc-400 italic">"{log.rationale}"</span>
                        </div>
                      </div>

                    </div>

                    {/* Metadata Footer */}
                    <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-t border-zinc-900/60 bg-zinc-950/20 text-[10px] text-zinc-500 font-mono">
                      <div className="flex flex-wrap items-center gap-4">
                        <span>Word Count: <strong className="text-zinc-400">{log.word_count} words</strong></span>
                        <span className="text-zinc-800">|</span>
                        <span>Velocity: <strong className="text-zinc-400">{elapsedSeconds} seconds elapsed</strong></span>
                      </div>
                      
                      <span>
                        Audited At: {new Date(log.evaluated_at * 1000).toLocaleString()}
                      </span>
                    </div>

                  </div>
                );
              })
            ) : (
              <div className="p-12 rounded-2xl border border-zinc-900 bg-zinc-950/30 text-center space-y-2">
                <Search className="w-8 h-8 text-zinc-700 mx-auto" />
                <p className="text-sm font-semibold text-zinc-500">No shift log reports match the current filter.</p>
                <p className="text-xs text-zinc-600">Try adjusting your filters or submitting a new worker report in the mobile preview console.</p>
              </div>
            )}
          </div>

        </div>

      </div>
    );
  }
}
