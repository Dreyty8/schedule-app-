import { motion, AnimatePresence } from "motion/react";
import { X, Plus, GripVertical, Check } from "lucide-react";
import React, { useState, useRef, useEffect } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DAYS, TIME_SLOTS, SUBJECT_COLORS } from "@/src/constants";
import { ScheduleEntry, Day, StudentEntry } from "@/src/types";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
  defaultDropAnimationSideEffects,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

interface ScheduleTableProps {
  entries: ScheduleEntry[];
  onDelete: (day: Day, timeSlot: string, studentId: string) => void;
  onUpdateStudent: (day: Day, timeSlot: string, studentId: string, updates: Partial<StudentEntry>) => void;
  onMoveStudent: (studentId: string, fromDay: Day, fromTime: string, toDay: Day, toTime: string) => void;
  filterText?: string;
  timeSlots: string[];
}

interface SortableStudentCardProps {
  key?: string;
  student: StudentEntry;
  day: Day;
  time: string;
  onDelete: (day: Day, timeSlot: string, studentId: string) => void;
  onUpdateStudent: (day: Day, timeSlot: string, studentId: string, updates: Partial<StudentEntry>) => void;
}

function SortableStudentCard({ student, day, time, onDelete, onUpdateStudent }: SortableStudentCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: `${student.id}-${day}-${time}`,
    data: {
      student,
      day,
      time,
    },
  });

  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(student.name);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing) {
      inputRef.current?.focus();
    }
  }, [isEditing]);

  const handleDoubleClick = () => {
    setIsEditing(true);
  };

  const handleSave = () => {
    if (editName.trim() && editName !== student.name) {
      onUpdateStudent(day, time, student.id, { name: editName.trim() });
    }
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleSave();
    if (e.key === "Escape") {
      setEditName(student.name);
      setIsEditing(false);
    }
  };

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="relative group/card"
    >
      <div
        className={`w-full rounded-sm border p-1.5 transition-all duration-200 hover:shadow-sm bg-white border-l-2 ${
          SUBJECT_COLORS[student.subject] || SUBJECT_COLORS.Default
        }`}
        onDoubleClick={handleDoubleClick}
      >
        <div className="flex items-center gap-1.5 pr-6">
          <div {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing p-0 text-slate-300 hover:text-slate-500">
            <GripVertical className="h-[6px] w-[6px]" />
          </div>
          <div className="flex flex-col items-start min-w-0 flex-1">
            {isEditing ? (
              <div className="flex items-center gap-1 w-full">
                <Input
                  ref={inputRef}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  onBlur={handleSave}
                  onKeyDown={handleKeyDown}
                  className="h-6 py-0 px-1 text-[11px] font-bold rounded border-slate-200"
                />
              </div>
            ) : (
              <span className="font-bold text-slate-900 text-[11px] leading-tight truncate w-full">
                {student.name}
              </span>
            )}
            <span className="text-[9px] font-bold text-emerald-600 uppercase tracking-wider truncate w-full">
              {student.subject}
            </span>
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="absolute right-0.5 top-0.5 h-5 w-5 opacity-0 group-hover/card:opacity-100 transition-all hover:bg-red-50 hover:text-red-600 rounded-full"
          onClick={() => onDelete(day, time, student.id)}
        >
          <X className="h-3 w-3" />
        </Button>
      </div>
    </div>
  );
}

export function ScheduleTable({ entries, onDelete, onUpdateStudent, onMoveStudent, filterText = "", timeSlots }: ScheduleTableProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const getStudentsForSlot = (day: Day, timeSlot: string) => {
    const entry = entries.find((e) => e.day === day && e.timeSlot === timeSlot);
    if (!entry) return [];
    
    const trimmedFilter = filterText.trim().toLowerCase();
    if (!trimmedFilter) return entry.students;
    
    const searchTerms = trimmedFilter.split(/\s+/);
    
    return entry.students.filter((student) => {
      const studentName = student.name.toLowerCase();
      const studentSubject = student.subject.toLowerCase();
      return searchTerms.every(term => 
        studentName.includes(term) || studentSubject.includes(term)
      );
    });
  };

  const handleDragEnd = (event: any) => {
    const { active, over } = event;
    if (!over) return;

    const activeData = active.data.current;
    const overId = over.id; // Format: "day-time" for cells

    if (typeof overId === 'string' && overId.includes('|')) {
      const [toDay, toTime] = overId.split('|');
      if (activeData.day !== toDay || activeData.time !== toTime) {
        onMoveStudent(activeData.student.id, activeData.day, activeData.time, toDay as Day, toTime);
      }
    }
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <div className="rounded-xl border bg-white shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50/80 hover:bg-slate-50/80 border-b-2">
              <TableHead className="w-[140px] font-bold text-slate-900 border-r bg-slate-100/50 text-center py-4">
                <span className="text-base font-black text-blue-600">Time</span>
              </TableHead>
              {DAYS.map((day) => (
                <TableHead key={day} className="font-bold text-slate-900 text-center py-4">
                  <span className="text-base font-black text-orange-600">{day}</span>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {timeSlots.map((time) => (
              <TableRow key={time} className="group hover:bg-slate-50/30 transition-colors">
                <TableCell className="font-bold text-slate-700 border-r bg-slate-50/50 py-6">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-xs sm:text-sm whitespace-nowrap">{time.split('-')[0].trim()}</span>
                    <span className="text-xs sm:text-sm whitespace-nowrap">{time.split('-')[1].trim()}</span>
                  </div>
                </TableCell>
                {DAYS.map((day) => {
                  const students = getStudentsForSlot(day, time);
                  const cellId = `${day}|${time}`;
                  
                  return (
                    <DroppableCell key={cellId} id={cellId}>
                      <div className="flex flex-col gap-1.5 min-h-[60px]">
                        <AnimatePresence mode="popLayout">
                          {students.map((student) => (
                            <SortableStudentCard
                              key={student.id}
                              student={student}
                              day={day}
                              time={time}
                              onDelete={onDelete}
                              onUpdateStudent={onUpdateStudent}
                            />
                          ))}
                        </AnimatePresence>
                        {students.length === 0 && (
                          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all pointer-events-none">
                            <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center">
                              <Plus className="h-3 w-3 text-slate-300" />
                            </div>
                          </div>
                        )}
                      </div>
                    </DroppableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </DndContext>
  );
}

import { useDroppable } from "@dnd-kit/core";

function DroppableCell({ id, children }: { id: string; children: React.ReactNode; key?: string }) {
  const { setNodeRef, isOver } = useDroppable({
    id,
  });

  return (
    <TableCell
      ref={setNodeRef}
      className={`p-2 align-top border-r last:border-r-0 relative transition-colors ${
        isOver ? "bg-orange-50/50" : ""
      }`}
    >
      {children}
    </TableCell>
  );
}
