'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { ClipboardList, Plus, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';

type Todo = {
  id: string;
  text: string;
  completed: boolean;
};

export default function TodoProcessor() {
  const [todos, setTodos] = React.useState<Todo[]>([]);
  const [inputValue, setInputValue] = React.useState('');

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputValue.trim() === '') return;

    const newTodo: Todo = {
      id: crypto.randomUUID(),
      text: inputValue.trim(),
      completed: false,
    };

    setTodos(prev => [newTodo, ...prev]);
    setInputValue('');
  };

  const toggleTodo = (id: string) => {
    setTodos(prev =>
      prev.map(todo =>
        todo.id === id ? { ...todo, completed: !todo.completed } : todo
      )
    );
  };

  const deleteTodo = (id: string) => {
    setTodos(prev => prev.filter(todo => todo.id !== id));
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline text-4xl flex items-center gap-2">
          <ClipboardList /> Task Manager
        </CardTitle>
        <CardDescription>
          Add, manage, and complete your tasks for the day.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleAddTask} className="flex gap-2 mb-6">
          <Input
            value={inputValue}
            onChange={e => setInputValue(e.target.value)}
            placeholder="e.g., Finish project report"
          />
          <Button type="submit" size="icon">
            <Plus className="h-4 w-4" />
            <span className="sr-only">Add Task</span>
          </Button>
        </form>

        <Separator />

        <div className="mt-6 space-y-3">
            {todos.length === 0 ? (
                <p className="text-center text-muted-foreground">No tasks yet. Add one to get started!</p>
            ) : (
                todos.map(todo => (
                    <div
                        key={todo.id}
                        className="flex items-center gap-3 p-3 rounded-md transition-colors bg-background hover:bg-muted/50"
                    >
                        <Checkbox
                        id={`task-${todo.id}`}
                        checked={todo.completed}
                        onCheckedChange={() => toggleTodo(todo.id)}
                        />
                        <label
                        htmlFor={`task-${todo.id}`}
                        className={cn(
                            'flex-1 text-sm cursor-pointer',
                            todo.completed && 'line-through text-muted-foreground'
                        )}
                        >
                        {todo.text}
                        </label>
                        <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => deleteTodo(todo.id)}
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        >
                        <Trash2 className="h-4 w-4" />
                        <span className="sr-only">Delete task</span>
                        </Button>
                    </div>
                ))
            )}
        </div>
      </CardContent>
    </Card>
  );
}
