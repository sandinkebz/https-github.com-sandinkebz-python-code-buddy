import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  CheckCircle2, Circle, Plus, Trash2, ListTodo, AlertTriangle, 
  Sparkles, Check, Filter, SortAsc, Search, Calendar, Tag, ArrowUpCircle, X
} from 'lucide-react';

interface TodoItem {
  id: string;
  title: string;
  completed: boolean;
  priority: 'high' | 'medium' | 'low';
  createdAt: string;
}

export const TodoManager: React.FC = () => {
  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [newTitle, setNewTitle] = useState('');
  const [newPriority, setNewPriority] = useState<'high' | 'medium' | 'low'>('medium');
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'all' | 'high' | 'medium' | 'low'>('all');

  // Load existing todo items on initial render
  useEffect(() => {
    const cached = localStorage.getItem('azania_citizen_todos');
    if (cached) {
      try {
        setTodos(JSON.parse(cached));
      } catch (e) {
        console.error('Error loading tasks:', e);
      }
    } else {
      // Seed high-fidelity sample tasks aligned with the Azania Ecosystem
      const initialSeed: TodoItem[] = [
        {
          id: 'task-1',
          title: 'Collect prescribed Amoxicillin from Soweto pharmacy node',
          completed: false,
          priority: 'high',
          createdAt: new Date(Date.now() - 3600000 * 2).toISOString()
        },
        {
          id: 'task-2',
          title: 'Complete medical consultation & diagnostic check with Dr. Sarah Khumalo',
          completed: true,
          priority: 'medium',
          createdAt: new Date(Date.now() - 3600000 * 24).toISOString()
        },
        {
          id: 'task-3',
          title: 'Authorize split-pay Commission balance via PayFast wallet',
          completed: false,
          priority: 'low',
          createdAt: new Date(Date.now() - 3600000 * 5).toISOString()
        }
      ];
      setTodos(initialSeed);
      localStorage.setItem('azania_citizen_todos', JSON.stringify(initialSeed));
    }
  }, []);

  // Sync to local storage on changes
  const saveTodos = (updatedTodos: TodoItem[]) => {
    setTodos(updatedTodos);
    localStorage.setItem('azania_citizen_todos', JSON.stringify(updatedTodos));
  };

  // Create new task
  const handleAddTodo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const newTodo: TodoItem = {
      id: `task-${Date.now()}`,
      title: newTitle.trim(),
      completed: false,
      priority: newPriority,
      createdAt: new Date().toISOString()
    };

    saveTodos([newTodo, ...todos]);
    setNewTitle('');
    setNewPriority('medium');
  };

  // Toggle tasks completion
  const handleToggleComplete = (id: string) => {
    const updated = todos.map(todo => 
      todo.id === id ? { ...todo, completed: !todo.completed } : todo
    );
    saveTodos(updated);
  };

  // Change priority of an existing task
  const handleChangePriority = (id: string, prio: 'high' | 'medium' | 'low') => {
    const updated = todos.map(todo => 
      todo.id === id ? { ...todo, priority: prio } : todo
    );
    saveTodos(updated);
  };

  // Delete a task
  const handleDeleteTodo = (id: string) => {
    const updated = todos.filter(todo => todo.id !== id);
    saveTodos(updated);
  };

  // Clear completed tasks
  const handleClearCompleted = () => {
    const updated = todos.filter(todo => !todo.completed);
    saveTodos(updated);
  };

  // Helper properties to calculate statistics
  const totalCount = todos.length;
  const completedCount = todos.filter(t => t.completed).length;
  const pendingCount = totalCount - completedCount;

  // Filter tasks list based on current selection & query
  const filteredTodos = todos.filter(todo => {
    const statusMatch = 
      filter === 'all' ? true :
      filter === 'active' ? !todo.completed :
      todo.completed;

    const priorityMatch = 
      priorityFilter === 'all' ? true : 
      todo.priority === priorityFilter;

    const searchMatch = 
      todo.title.toLowerCase().includes(searchQuery.toLowerCase());

    return statusMatch && priorityMatch && searchMatch;
  });

  // Color mappings for each priority level
  const priorityStyles = {
    high: {
      bg: 'bg-rose-50 border-rose-150 text-rose-700',
      tag: 'bg-rose-500/10 border-rose-200 text-rose-700',
      dot: 'bg-rose-500',
      border: 'border-rose-100',
      title: 'High Priority'
    },
    medium: {
      bg: 'bg-amber-50 border-amber-150 text-amber-700',
      tag: 'bg-amber-500/10 border-amber-200 text-amber-700',
      dot: 'bg-amber-500',
      border: 'border-amber-100',
      title: 'Medium Priority'
    },
    low: {
      bg: 'bg-blue-50 border-blue-150 text-blue-700',
      tag: 'bg-blue-500/10 border-blue-200 text-blue-700',
      dot: 'bg-blue-500',
      border: 'border-blue-100',
      title: 'Low Priority'
    }
  };

  return (
    <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-5">
      {/* Title Header */}
      <div className="flex justify-between items-center pb-2 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <span className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
            <ListTodo className="w-5 h-5" />
          </span>
          <div>
            <h4 className="font-extrabold text-slate-900 text-sm">Citizen Service Worklist</h4>
            <div className="flex gap-2 items-center">
              <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Ecosystem Active Tasks</p>
              <div className="flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-pulse" />
                <span className="text-[9px] text-indigo-600 font-bold uppercase">{pendingCount} Pending</span>
              </div>
            </div>
          </div>
        </div>
        
        {todos.length > 0 && (
          <div className="text-[10px] bg-indigo-50/50 border border-indigo-100 px-2.5 py-1 rounded-xl text-indigo-700 font-black tracking-wide">
            {completedCount}/{totalCount} DONE ({Math.round((completedCount/totalCount)*100)}%)
          </div>
        )}
      </div>

      {/* Task Input Creation Form */}
      <form onSubmit={handleAddTodo} className="space-y-4 bg-slate-50 border border-slate-150 p-4 rounded-2xl">
        <div>
          <label className="text-[9px] font-black uppercase text-slate-400 tracking-wider block mb-1">New Task Description</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g. Authenticate clinical verification code..."
              className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 font-semibold text-slate-800 placeholder-slate-400"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
          {/* Priority selector */}
          <div className="space-y-1">
            <label className="text-[9px] font-black uppercase text-slate-400 tracking-wider block">Set Task Priority</label>
            <div className="flex gap-1.5">
              {(['high', 'medium', 'low'] as const).map((prio) => (
                <button
                  key={prio}
                  type="button"
                  onClick={() => setNewPriority(prio)}
                  className={`px-3 py-1.5 rounded-xl text-[10px] uppercase font-extrabold tracking-wide border cursor-pointer transition-all flex items-center gap-1.5 capitalize ${
                    newPriority === prio
                      ? prio === 'high' ? 'bg-rose-500 border-rose-600 text-white shadow-xs'
                        : prio === 'medium' ? 'bg-amber-500 border-amber-600 text-white shadow-xs'
                        : 'bg-blue-600 border-blue-700 text-white shadow-xs'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${newPriority === prio ? 'bg-white' : priorityStyles[prio].dot}`} />
                  {prio}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={!newTitle.trim()}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-[10px] font-black uppercase tracking-wider rounded-xl transition-all shadow-xs shrink-0 cursor-pointer flex items-center justify-center gap-1.5 h-9"
          >
            <Plus className="w-4 h-4" />
            Add Task
          </button>
        </div>
      </form>

      {/* Filter and Search Drawer */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-1">
        {/* Search Input bar */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search task registry..."
            className="w-full bg-slate-50 border border-slate-150 pl-9 pr-8 py-1.5 text-[11px] rounded-xl focus:outline-none focus:border-indigo-500 text-slate-800 placeholder-slate-400 font-semibold"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-200/50 transition-all cursor-pointer flex items-center justify-center"
              title="Clear search"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Priority Filter Selection list */}
        <div className="flex gap-2 justify-end">
          <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            <Filter className="w-3.5 h-3.5" />
            Prio:
          </div>
          <select
            value={priorityFilter}
            onChange={(e: any) => setPriorityFilter(e.target.value)}
            className="bg-slate-50 border border-slate-150 rounded-xl px-2.5 py-1 text-[11px] font-bold text-slate-700 focus:outline-none focus:border-indigo-500"
          >
            <option value="all">All Priorities</option>
            <option value="high">🔴 High Only</option>
            <option value="medium">🟡 Medium Only</option>
            <option value="low">🔵 Low Only</option>
          </select>
        </div>
      </div>

      {/* Task List Status Filters */}
      <div className="flex justify-between items-center gap-2 pt-1 border-t border-slate-100">
        <div className="flex gap-1.5">
          {(['all', 'active', 'completed'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilter(status)}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-wider cursor-pointer border transition-all ${
                filter === status 
                  ? 'bg-slate-900 border-slate-950 text-white' 
                  : 'bg-white border-slate-200/60 text-slate-400 hover:text-slate-600'
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        {completedCount > 0 && (
          <button
            type="button"
            onClick={handleClearCompleted}
            className="text-[9px] font-black uppercase text-slate-400 hover:text-rose-600 flex items-center gap-1 cursor-pointer"
          >
            <Trash2 className="w-3 h-3 text-rose-500" />
            Clear Done ({completedCount})
          </button>
        )}
      </div>

      {/* Actual Todos List rendering */}
      <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
        <AnimatePresence initial={false}>
          {filteredTodos.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="py-12 text-center border-2 border-dashed border-slate-150 rounded-2xl"
            >
              <span className="p-3 bg-slate-50 text-slate-450 border border-slate-150 rounded-full inline-block mb-2">
                <ListTodo className="w-5 h-5 text-slate-350" />
              </span>
              <p className="text-xs text-slate-400 font-semibold">No synchronized tasks found match</p>
              <p className="text-[10px] text-slate-450 mt-1 max-w-[280px] mx-auto">Create a task using priority tags to track digital services workflows securely.</p>
            </motion.div>
          ) : (
            filteredTodos.map((todo) => {
              const style = priorityStyles[todo.priority];
              return (
                <motion.div
                  key={todo.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -15 }}
                  className={`flex items-start justify-between gap-3 p-3.5 border rounded-2xl transition-all ${
                    todo.completed 
                      ? 'bg-slate-50/50 border-slate-150' 
                      : 'bg-white border-slate-200 hover:shadow-xs hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {/* Checkbox Trigger */}
                    <button
                      type="button"
                      onClick={() => handleToggleComplete(todo.id)}
                      className="mt-0.5 text-slate-400 hover:text-indigo-600 transition-colors cursor-pointer shrink-0"
                    >
                      {todo.completed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 fill-emerald-50" />
                      ) : (
                        <Circle className="w-4 h-4 text-slate-300 hover:text-slate-400" />
                      )}
                    </button>

                    <div className="space-y-1.5">
                      <p className={`text-xs font-extrabold leading-normal select-none ${
                        todo.completed ? 'text-slate-400 line-through' : 'text-slate-800'
                      }`}>
                        {todo.title}
                      </p>

                      {/* Info Footnote and Priority Pill Tag */}
                      <div className="flex flex-wrap items-center gap-2">
                        {/* Interactive Priorities Selector Bubble Pills */}
                        <div className="flex items-center gap-1 border border-slate-150 bg-slate-50 rounded-lg px-1.5 py-0.5">
                          <span className="text-[8px] font-black uppercase text-slate-400 tracking-wider">Priority:</span>
                          <span className={`inline-flex items-center gap-1 text-[8.5px] font-black uppercase px-2 py-0.5 rounded-md border tracking-wider select-none ${style.tag}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
                            {todo.priority}
                          </span>
                        </div>

                        {/* Inline priority re-assign toggle to quickly elevate or decrease priority */}
                        <div className="flex items-center gap-1">
                          {(['high', 'medium', 'low'] as const).map(p => (
                            <button
                              key={p}
                              type="button"
                              onClick={() => handleChangePriority(todo.id, p)}
                              className={`text-[8px] font-black uppercase p-1 rounded-md transition-all cursor-pointer ${
                                todo.priority === p 
                                  ? 'bg-slate-900 text-white' 
                                  : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                              }`}
                              title={`Set priority ${p}`}
                            >
                              {p.charAt(0).toUpperCase()}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Actions column on right */}
                  <button
                    type="button"
                    onClick={() => handleDeleteTodo(todo.id)}
                    className="p-1.5 text-slate-350 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all cursor-pointer self-start shrink-0"
                    title="Delete task copy"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </motion.div>
              );
            })
          )}
        </AnimatePresence>
      </div>

      {/* Decorative prompt guide footer */}
      <div className="p-3 bg-indigo-50/20 border border-indigo-100/40 rounded-2xl">
        <p className="text-[9.5px] text-slate-500 leading-normal">
          💡 This ledger task queue is synchronized to citizen local storage. Change task categories directly by clicking secondary priority bubbles to optimize diagnostic tracking loops.
        </p>
      </div>
    </div>
  );
};
