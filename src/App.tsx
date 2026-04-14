import { useState, useEffect, FormEvent } from "react";
import { GraduationCap, Calendar as CalendarIcon, Download, Search, Trash2, LogIn, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScheduleTable } from "./components/ScheduleTable";
import { AddEntryDialog } from "./components/AddEntryDialog";
import { Day, ScheduleEntry, StudentEntry } from "./types";
import { motion, AnimatePresence } from "motion/react";
import { TIME_SLOTS as INITIAL_TIME_SLOTS } from "./constants";
import { sortTimeSlots } from "./lib/timeUtils";
import { auth, db } from "./lib/firebase";
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut,
  User,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword
} from "firebase/auth";
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc,
  writeBatch,
  getDocs
} from "firebase/firestore";

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [entries, setEntries] = useState<ScheduleEntry[]>([]);
  const [timeSlots, setTimeSlots] = useState<string[]>(INITIAL_TIME_SLOTS);
  const [searchQuery, setSearchQuery] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);
  const [authError, setAuthError] = useState("");
  const [loginMethod, setLoginMethod] = useState<"google" | "email">("google");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) {
      setEntries([]);
      return;
    }

    const q = query(collection(db, "schedules"), where("userId", "==", user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedEntries: ScheduleEntry[] = [];
      snapshot.forEach((doc) => {
        fetchedEntries.push({ ...doc.data(), id: doc.id } as ScheduleEntry & { id: string });
      });
      setEntries(fetchedEntries);
      
      // Update time slots based on fetched entries
      const entrySlots = fetchedEntries.map(e => e.timeSlot);
      const combined = Array.from(new Set([...INITIAL_TIME_SLOTS, ...entrySlots]));
      setTimeSlots(sortTimeSlots(combined));
    });

    return () => unsubscribe();
  }, [user]);

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Login failed:", error);
    }
  };

  const handleEmailAuth = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError("");
    try {
      if (isSignUp) {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (error: any) {
      setAuthError(error.message);
    }
  };

  const handleLogout = () => signOut(auth);

  const handleUpdateStudent = async (day: Day, timeSlot: string, studentId: string, updates: Partial<StudentEntry>) => {
    if (!user) return;

    const entry = entries.find((e) => e.day === day && e.timeSlot === timeSlot);
    if (!entry) return;

    const entryId = (entry as any).id;
    const updatedStudents = entry.students.map((s) => 
      s.id === studentId ? { ...s, ...updates } : s
    );

    await updateDoc(doc(db, "schedules", entryId), {
      students: updatedStudents
    });
  };

  const handleMoveStudent = async (studentId: string, fromDay: Day, fromTime: string, toDay: Day, toTime: string) => {
    if (!user) return;

    const fromEntry = entries.find((e) => e.day === fromDay && e.timeSlot === fromTime);
    if (!fromEntry) return;

    const student = fromEntry.students.find((s) => s.id === studentId);
    if (!student) return;

    const batch = writeBatch(db);

    // Remove from old slot
    const updatedFromStudents = fromEntry.students.filter((s) => s.id !== studentId);
    if (updatedFromStudents.length === 0) {
      batch.delete(doc(db, "schedules", (fromEntry as any).id));
    } else {
      batch.update(doc(db, "schedules", (fromEntry as any).id), {
        students: updatedFromStudents
      });
    }

    // Add to new slot
    const toEntry = entries.find((e) => e.day === toDay && e.timeSlot === toTime);
    if (toEntry) {
      batch.update(doc(db, "schedules", (toEntry as any).id), {
        students: [...toEntry.students, student]
      });
    } else {
      const newDocRef = doc(collection(db, "schedules"));
      batch.set(newDocRef, {
        day: toDay,
        timeSlot: toTime,
        students: [student],
        userId: user.uid
      });
    }

    await batch.commit();
  };

  const handleAddEntry = async (day: Day, timeSlot: string, student: StudentEntry) => {
    if (!user) return;

    const existingEntry = entries.find(
      (e) => e.day === day && e.timeSlot === timeSlot
    );

    if (existingEntry) {
      const entryDoc = doc(db, "schedules", (existingEntry as any).id);
      await updateDoc(entryDoc, {
        students: [...existingEntry.students, student]
      });
    } else {
      await addDoc(collection(db, "schedules"), {
        day,
        timeSlot,
        students: [student],
        userId: user.uid
      });
    }
  };

  const handleDeleteEntry = async (day: Day, timeSlot: string, studentId: string) => {
    if (!user) return;

    const entry = entries.find((e) => e.day === day && e.timeSlot === timeSlot);
    if (!entry) return;

    const entryId = (entry as any).id;
    const updatedStudents = entry.students.filter((s) => s.id !== studentId);

    if (updatedStudents.length === 0) {
      await deleteDoc(doc(db, "schedules", entryId));
    } else {
      await updateDoc(doc(db, "schedules", entryId), {
        students: updatedStudents
      });
    }
  };

  const handleClearAll = async () => {
    if (!user) return;
    if (window.confirm("Are you sure you want to clear your entire schedule?")) {
      const q = query(collection(db, "schedules"), where("userId", "==", user.uid));
      const snapshot = await getDocs(q);
      const batch = writeBatch(db);
      snapshot.forEach((doc) => {
        batch.delete(doc.ref);
      });
      await batch.commit();
    }
  };

  const handleExport = () => {
    const csvContent = "data:text/csv;charset=utf-8," 
      + "Day,Time,Student,Subject\n"
      + entries.flatMap(e => 
          e.students.map(s => `${e.day},"${e.timeSlot}","${s.name}","${s.subject}"`)
        ).join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "xy_academy_schedule.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-slate-900 font-sans selection:bg-orange-100 selection:text-orange-900">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="bg-slate-900 p-2 rounded-xl shadow-lg shadow-slate-200">
              <GraduationCap className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tighter text-slate-900 leading-none">
                XY ACADEMY
              </h1>
              <div className="flex items-center gap-2 mt-1">
                <span className="h-1.5 w-1.5 rounded-full bg-orange-500 animate-pulse" />
                <p className="text-[10px] uppercase tracking-[0.2em] text-slate-500 font-bold">
                  Schedule System
                </p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {user ? (
              <>
                <Button variant="outline" size="sm" className="hidden sm:flex gap-2 rounded-lg border-slate-200 hover:bg-slate-50" onClick={handleExport}>
                  <Download className="h-4 w-4" />
                  <span className="font-semibold">Export</span>
                </Button>
                <div className="h-8 w-[1px] bg-slate-200 hidden sm:block mx-2" />
                <Button variant="ghost" size="sm" className="gap-2 text-slate-600 hover:text-red-600" onClick={handleLogout}>
                  <LogOut className="h-4 w-4" />
                  <span className="font-semibold">Logout</span>
                </Button>
              </>
            ) : (
              <Button variant="default" size="sm" className="gap-2 bg-slate-900 text-white rounded-lg" onClick={handleLogin}>
                <LogIn className="h-4 w-4" />
                <span className="font-semibold">Login</span>
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 mb-10">
            <div className="flex-1">
              <h2 className="text-4xl font-black text-slate-900 tracking-tight mb-2">
                Weekly Schedule
              </h2>
              <p className="text-slate-500 text-lg max-w-2xl font-medium leading-relaxed">
                A high-precision overview of student assignments and departmental timings.
              </p>
            </div>
            
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
              <div className="relative group">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-orange-500 transition-colors" />
                <Input 
                  placeholder="Search student or subject..." 
                  className="pl-10 bg-white border-slate-200 focus:border-orange-500 focus:ring-orange-500/10 rounded-xl w-full sm:w-72 h-11 transition-all"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              
              <div className="flex items-center gap-3">
                <Button 
                  variant="outline" 
                  size="icon" 
                  className="h-11 w-11 rounded-xl border-slate-200 text-slate-400 hover:text-red-600 hover:bg-red-50 hover:border-red-100 transition-all"
                  onClick={handleClearAll}
                  title="Clear All"
                  disabled={!user}
                >
                  <Trash2 className="h-5 w-5" />
                </Button>
              </div>
            </div>
          </div>

          {!isAuthReady ? (
            <div className="flex items-center justify-center py-20">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900"></div>
            </div>
          ) : !user ? (
            <div className="flex flex-col items-center justify-center py-12 bg-white rounded-3xl border shadow-sm max-w-md mx-auto">
              <LogIn className="h-12 w-12 text-slate-200 mb-4" />
              <h3 className="text-xl font-bold text-slate-900">Sign in to manage schedule</h3>
              <p className="text-slate-500 text-center mt-2 mb-8 px-6">
                Connect your account to save and sync your academy schedule across devices.
              </p>

              <div className="w-full px-8 space-y-4">
                {loginMethod === "google" ? (
                  <>
                    <Button onClick={handleLogin} className="w-full bg-slate-900 text-white rounded-xl h-12 font-bold shadow-lg flex items-center justify-center gap-2">
                      <svg className="h-5 w-5" viewBox="0 0 24 24">
                        <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                        <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                        <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
                        <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                      </svg>
                      Login with Google
                    </Button>
                    <Button variant="ghost" onClick={() => setLoginMethod("email")} className="w-full text-slate-500 font-bold">
                      Use Email Address Instead
                    </Button>
                  </>
                ) : (
                  <form onSubmit={handleEmailAuth} className="space-y-4">
                    <div className="space-y-2">
                      <Input 
                        type="email" 
                        placeholder="Email Address" 
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="rounded-xl h-12"
                        required
                      />
                      <Input 
                        type="password" 
                        placeholder="Password" 
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="rounded-xl h-12"
                        required
                      />
                    </div>
                    {authError && <p className="text-red-500 text-xs font-medium px-1">{authError}</p>}
                    <Button type="submit" className="w-full bg-slate-900 text-white rounded-xl h-12 font-bold shadow-lg">
                      {isSignUp ? "Create Account" : "Sign In"}
                    </Button>
                    <div className="flex flex-col gap-2">
                      <Button variant="ghost" type="button" onClick={() => setIsSignUp(!isSignUp)} className="w-full text-slate-500 text-xs font-bold">
                        {isSignUp ? "Already have an account? Sign In" : "Don't have an account? Sign Up"}
                      </Button>
                      <Button variant="ghost" type="button" onClick={() => setLoginMethod("google")} className="w-full text-slate-500 text-xs font-bold">
                        Back to Google Login
                      </Button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto pb-4">
                <div className="min-w-[1000px]">
                  <ScheduleTable 
                    entries={entries} 
                    onDelete={handleDeleteEntry}
                    onUpdateStudent={handleUpdateStudent}
                    onMoveStudent={handleMoveStudent}
                    filterText={searchQuery}
                    timeSlots={timeSlots}
                  />
                </div>
              </div>
              
              {entries.length === 0 && (
                <div className="flex flex-col items-center justify-center py-20 bg-white rounded-xl border border-dashed">
                  <CalendarIcon className="h-12 w-12 text-slate-200 mb-4" />
                  <h3 className="text-lg font-medium text-slate-900">No schedule entries yet</h3>
                  <p className="text-slate-500 max-w-xs text-center mt-1">
                    Start by adding a student assignment using the plus button in the bottom right.
                  </p>
                </div>
              )}
            </>
          )}
        </motion.div>
      </main>

      {user && <AddEntryDialog onAdd={handleAddEntry} />}
    </div>
  );
}


