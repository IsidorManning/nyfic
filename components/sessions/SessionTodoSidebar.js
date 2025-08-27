"use client";
import { useState, useEffect } from 'react';
import SlideInSidebar from '@/components/SlideInSidebar';
import {
  TextField,
  Button,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Checkbox,
  IconButton,
} from '@mui/material';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import DeleteIcon from '@mui/icons-material/Delete';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

const SessionTodoSidebar = ({ isOpen, onClose, initialTodos = [], onChange }) => {
  const [todos, setTodos] = useState(initialTodos);
  const [newTask, setNewTask] = useState('');

  useEffect(() => {
    setTodos(initialTodos);
  }, [initialTodos]);

  const handleAdd = () => {
    if (!newTask.trim()) return;
    const updated = [
      ...todos,
      { id: Date.now(), text: newTask.trim(), completed: false },
    ];
    setTodos(updated);
    onChange?.(updated);
    setNewTask('');
  };

  const toggleTodo = (id) => {
    const updated = todos.map((t) =>
      t.id === id ? { ...t, completed: !t.completed } : t
    );
    setTodos(updated);
    onChange?.(updated);
  };

  const removeTodo = (id) => {
    const updated = todos.filter((t) => t.id !== id);
    setTodos(updated);
    onChange?.(updated);
  };

  const sensors = useSensors(useSensor(PointerSensor));

  const handleDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return;
    const oldIndex = todos.findIndex((t) => t.id === active.id);
    const newIndex = todos.findIndex((t) => t.id === over.id);
    const reordered = arrayMove(todos, oldIndex, newIndex);
    setTodos(reordered);
    onChange?.(reordered);
  };

  const SortableTask = ({ todo }) => {
    const { attributes, listeners, setNodeRef, transform, transition } =
      useSortable({ id: todo.id });
    const style = {
      transform: CSS.Transform.toString(transform),
      transition,
    };
    return (
      <ListItem
        ref={setNodeRef}
        style={style}
        {...attributes}
        sx={{
          bgcolor: 'rgba(206,171,177,0.1)',
          mb: 1,
          borderRadius: 1,
          p: 2,
          border: '1px solid',
          borderColor: 'text.pink',
        }}
        secondaryAction={
          <IconButton
            edge="end"
            onClick={() => removeTodo(todo.id)}
            sx={{ color: 'error.main' }}
          >
            <DeleteIcon />
          </IconButton>
        }
      >
        <ListItemIcon
          {...listeners}
          sx={{ minWidth: 40, cursor: 'grab', color: 'text.pink' }}
        >
          <ArrowDownwardIcon />
        </ListItemIcon>
        <Checkbox
          edge="start"
          checked={todo.completed}
          onChange={() => toggleTodo(todo.id)}
          sx={{
            mr: 2,
            color: 'text.pink',
            '&.Mui-checked': { color: 'text.pink' },
          }}
        />
        <ListItemText
          primary={todo.text}
          sx={{ color: 'text.pink' }}
          primaryTypographyProps={{
            sx: {
              textDecoration: todo.completed ? 'line-through' : 'none',
              fontSize: '1.25rem',
            },
          }}
        />
      </ListItem>
    );
  };

  return (
    <SlideInSidebar
      isOpen={isOpen}
      onClose={onClose}
      title="Session Tasks"
      titleColor="text.pink"
    >
      <div className="p-4">
        <div className="flex gap-2 mb-4">
          <TextField
            label="New Task"
            value={newTask}
            onChange={(e) => setNewTask(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAdd();
            }}
            fullWidth
            size="medium"
            sx={{
              '& .MuiInputLabel-root': { color: 'text.pink' },
              '& .MuiInputLabel-root.Mui-focused': { color: 'text.pink' },
              '& .MuiOutlinedInput-root': {
                color: 'text.pink',
                '& fieldset': { borderColor: 'text.pink' },
                '&:hover fieldset': { borderColor: 'text.pink' },
                '&.Mui-focused fieldset': { borderColor: 'text.pink' },
              },
            }}
          />
          <Button
            variant="contained"
            onClick={handleAdd}
            sx={{
              py: 1.5,
              px: 3,
              bgcolor: 'text.pink',
              color: 'text.black',
              '&:hover': { bgcolor: 'text.pink', opacity: 0.9 },
            }}
          >
            Add
          </Button>
        </div>
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={todos.map((t) => t.id)}
            strategy={verticalListSortingStrategy}
          >
            <List>
              {todos.map((todo) => (
                <SortableTask key={todo.id} todo={todo} />
              ))}
            </List>
          </SortableContext>
        </DndContext>
      </div>
    </SlideInSidebar>
  );
};

export default SessionTodoSidebar;