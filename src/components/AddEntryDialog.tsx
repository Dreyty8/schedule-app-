import React, { useState, useRef } from "react";
import { Plus, Upload, FileText, AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DAYS, TIME_SLOTS, SUBJECTS } from "@/src/constants";
import { Day, StudentEntry } from "@/src/types";
import Papa from "papaparse";

interface AddEntryDialogProps {
  onAdd: (day: Day, timeSlot: string, student: StudentEntry) => void;
}

export function AddEntryDialog({ onAdd }: AddEntryDialogProps) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"single" | "bulk">("single");
  const [day, setDay] = useState<Day>("Mon");
  
  // Start Time State
  const [startHour, setStartHour] = useState("8");
  const [startMinute, setStartMinute] = useState("00");
  const [startPeriod, setStartPeriod] = useState("am");
  
  // End Time State
  const [endHour, setEndHour] = useState("10");
  const [endMinute, setEndMinute] = useState("00");
  const [endPeriod, setEndPeriod] = useState("am");

  const [studentName, setStudentName] = useState("");
  const [subject, setSubject] = useState(SUBJECTS[0]);
  
  // Bulk Upload State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [parseResult, setParseResult] = useState<{ success: number; errors: string[] } | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "single") {
      if (!studentName || !subject) return;

      const timeSlot = `${startHour}:${startMinute} ${startPeriod} - ${endHour}:${endMinute} ${endPeriod}`;

      onAdd(day, timeSlot, {
        id: crypto.randomUUID(),
        name: studentName,
        subject,
      });

      setStudentName("");
      setOpen(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsParsing(true);
    setParseResult(null);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        let successCount = 0;
        const errors: string[] = [];

        results.data.forEach((row: any, index) => {
          const { Day: csvDay, Time: csvTime, Student: csvStudent, Subject: csvSubject } = row;
          
          if (!csvDay || !csvTime || !csvStudent || !csvSubject) {
            errors.push(`Row ${index + 1}: Missing required fields`);
            return;
          }

          if (!DAYS.includes(csvDay as Day)) {
            errors.push(`Row ${index + 1}: Invalid day "${csvDay}"`);
            return;
          }

          onAdd(csvDay as Day, csvTime, {
            id: crypto.randomUUID(),
            name: csvStudent,
            subject: csvSubject,
          });
          successCount++;
        });

        setParseResult({ success: successCount, errors });
        setIsParsing(false);
        if (errors.length === 0 && successCount > 0) {
          setTimeout(() => {
            setOpen(false);
            setParseResult(null);
          }, 1500);
        }
      },
      error: (error) => {
        setParseResult({ success: 0, errors: [error.message] });
        setIsParsing(false);
      }
    });
  };

  const hours = Array.from({ length: 12 }, (_, i) => (i + 1).toString());
  const minutes = ["00", "05", "10", "15", "20", "25", "30", "35", "40", "45", "50", "55"];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button className="fixed bottom-10 right-10 h-16 w-16 rounded-2xl shadow-2xl bg-slate-900 hover:bg-slate-800 text-white transition-all hover:scale-110 active:scale-95 border-4 border-white" />
        }
      >
        <Plus className="h-8 w-8" />
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px] rounded-3xl border-none shadow-2xl p-0 overflow-hidden">
        <form onSubmit={handleSubmit}>
          <div className="bg-slate-900 p-8 text-white">
            <DialogHeader>
              <DialogTitle className="text-2xl font-black tracking-tight text-white">Add Student Schedule</DialogTitle>
              <DialogDescription className="text-slate-400 font-medium">
                Assign a student to a specific day and time slot.
              </DialogDescription>
            </DialogHeader>
            
            <div className="flex gap-1 bg-slate-800/50 p-1 rounded-xl mt-6 border border-slate-700">
              <Button 
                type="button"
                variant="ghost" 
                onClick={() => setMode("single")}
                className={`flex-1 rounded-lg text-xs font-bold h-9 transition-all ${mode === "single" ? "bg-slate-700 text-white shadow-sm" : "text-slate-400 hover:text-white"}`}
              >
                Single Entry
              </Button>
              <Button 
                type="button"
                variant="ghost" 
                onClick={() => setMode("bulk")}
                className={`flex-1 rounded-lg text-xs font-bold h-9 transition-all ${mode === "bulk" ? "bg-slate-700 text-white shadow-sm" : "text-slate-400 hover:text-white"}`}
              >
                Bulk Upload (CSV)
              </Button>
            </div>
          </div>

          {mode === "single" ? (
            <>
              <div className="p-8 space-y-6">
                <div className="grid grid-cols-4 items-center gap-6">
                  <Label htmlFor="day" className="text-right font-bold text-slate-500 text-xs uppercase tracking-widest">
                    Day
                  </Label>
                  <div className="col-span-3">
                    <Select value={day} onValueChange={(v) => setDay(v as Day)}>
                      <SelectTrigger className="rounded-xl border-slate-200 h-11">
                        <SelectValue placeholder="Select day" />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl">
                        {DAYS.map((d) => (
                          <SelectItem key={d} value={d}>
                            {d}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Start Time Selection */}
                <div className="grid grid-cols-4 items-center gap-6">
                  <Label className="text-right font-bold text-slate-500 text-xs uppercase tracking-widest">Start Time</Label>
                  <div className="col-span-3 flex gap-2">
                    <Select value={startHour} onValueChange={setStartHour}>
                      <SelectTrigger className="w-full rounded-xl border-slate-200 h-11">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl">
                        {hours.map(h => <SelectItem key={h} value={h}>{h}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Select value={startMinute} onValueChange={setStartMinute}>
                      <SelectTrigger className="w-full rounded-xl border-slate-200 h-11">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl">
                        {minutes.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Select value={startPeriod} onValueChange={setStartPeriod}>
                      <SelectTrigger className="w-full rounded-xl border-slate-200 h-11">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl">
                        <SelectItem value="am">AM</SelectItem>
                        <SelectItem value="pm">PM</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* End Time Selection */}
                <div className="grid grid-cols-4 items-center gap-6">
                  <Label className="text-right font-bold text-slate-500 text-xs uppercase tracking-widest">End Time</Label>
                  <div className="col-span-3 flex gap-2">
                    <Select value={endHour} onValueChange={setEndHour}>
                      <SelectTrigger className="w-full rounded-xl border-slate-200 h-11">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl">
                        {hours.map(h => <SelectItem key={h} value={h}>{h}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Select value={endMinute} onValueChange={setEndMinute}>
                      <SelectTrigger className="w-full rounded-xl border-slate-200 h-11">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl">
                        {minutes.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Select value={endPeriod} onValueChange={setEndPeriod}>
                      <SelectTrigger className="w-full rounded-xl border-slate-200 h-11">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl">
                        <SelectItem value="am">AM</SelectItem>
                        <SelectItem value="pm">PM</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-4 items-center gap-6">
                  <Label htmlFor="name" className="text-right font-bold text-slate-500 text-xs uppercase tracking-widest">
                    Student
                  </Label>
                  <Input
                    id="name"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="e.g. Student A"
                    className="col-span-3 rounded-xl border-slate-200 h-11 focus:border-orange-500 focus:ring-orange-500/10 transition-all"
                    required
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-6">
                  <Label htmlFor="subject" className="text-right font-bold text-slate-500 text-xs uppercase tracking-widest">
                    Subject
                  </Label>
                  <div className="col-span-3">
                    <Select value={subject} onValueChange={setSubject}>
                      <SelectTrigger className="rounded-xl border-slate-200 h-11">
                        <SelectValue placeholder="Select subject" />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl">
                        {SUBJECTS.map((s) => (
                          <SelectItem key={s} value={s}>
                            {s}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
              <div className="p-8 bg-slate-50 flex justify-end gap-3">
                <Button 
                  type="button" 
                  variant="ghost" 
                  onClick={() => setOpen(false)}
                  className="rounded-xl font-bold text-slate-500 hover:text-slate-900"
                >
                  Cancel
                </Button>
                <Button type="submit" className="bg-orange-500 hover:bg-orange-600 text-white rounded-xl px-8 font-bold shadow-lg shadow-orange-200 transition-all hover:scale-105 active:scale-95 h-11">
                  Add to Schedule
                </Button>
              </div>
            </>
          ) : (
            <div className="p-8 space-y-6">
              <div className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200 rounded-3xl p-10 bg-slate-50/50 hover:bg-slate-50 transition-colors group cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  className="hidden" 
                  accept=".csv" 
                  onChange={handleFileUpload}
                />
                <div className="w-16 h-16 rounded-2xl bg-white shadow-sm border border-slate-100 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <Upload className="h-8 w-8 text-slate-400 group-hover:text-orange-500 transition-colors" />
                </div>
                <h4 className="text-lg font-bold text-slate-900">Upload CSV File</h4>
                <p className="text-slate-500 text-sm text-center mt-2 max-w-[240px]">
                  Drag and drop your file here, or click to browse.
                </p>
                <div className="mt-6 flex items-center gap-2 px-4 py-2 bg-white rounded-full border border-slate-100 shadow-sm">
                  <FileText className="h-4 w-4 text-slate-400" />
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Expected: Day,Time,Student,Subject</span>
                </div>
              </div>

              {isParsing && (
                <div className="flex items-center justify-center gap-3 text-slate-500 font-medium">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-slate-900"></div>
                  Parsing your file...
                </div>
              )}

              {parseResult && (
                <div className={`p-4 rounded-2xl border ${parseResult.errors.length > 0 ? 'bg-red-50 border-red-100' : 'bg-green-50 border-green-100'}`}>
                  <div className="flex items-center gap-3 mb-2">
                    {parseResult.errors.length > 0 ? (
                      <AlertCircle className="h-5 w-5 text-red-500" />
                    ) : (
                      <CheckCircle2 className="h-5 w-5 text-green-500" />
                    )}
                    <span className={`font-bold ${parseResult.errors.length > 0 ? 'text-red-700' : 'text-green-700'}`}>
                      {parseResult.success} entries added successfully
                    </span>
                  </div>
                  {parseResult.errors.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {parseResult.errors.slice(0, 3).map((err, i) => (
                        <p key={i} className="text-xs text-red-600 font-medium">• {err}</p>
                      ))}
                      {parseResult.errors.length > 3 && (
                        <p className="text-xs text-red-400 font-medium italic">...and {parseResult.errors.length - 3} more errors</p>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="p-4 bg-orange-50 rounded-2xl border border-orange-100">
                <h5 className="text-xs font-bold text-orange-800 uppercase tracking-widest mb-2">CSV Format Guide</h5>
                <p className="text-xs text-orange-700 leading-relaxed">
                  Your CSV should have headers: <code className="bg-white px-1 rounded">Day</code>, <code className="bg-white px-1 rounded">Time</code>, <code className="bg-white px-1 rounded">Student</code>, <code className="bg-white px-1 rounded">Subject</code>.
                  <br />
                  Example: <code className="bg-white px-1 rounded">Mon, 6:00 am - 8:00 am, John Doe, Math</code>
                </p>
              </div>
            </div>
          )}
        </form>
      </DialogContent>
    </Dialog>
  );
}

