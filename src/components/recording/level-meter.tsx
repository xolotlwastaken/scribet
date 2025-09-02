// Visual audio level meter component

'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils/cn';

interface LevelMeterProps {
  level: number; // 0-100
  peak?: number; // 0-100
  isRecording?: boolean;
  className?: string;
}

export function LevelMeter({ level, peak = 0, isRecording = false, className }: LevelMeterProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      const width = canvas.width;
      const height = canvas.height;

      // Clear canvas
      ctx.clearRect(0, 0, width, height);

      // Draw background
      ctx.fillStyle = '#e5e7eb';
      ctx.fillRect(0, 0, width, height);

      // Draw level bar
      const levelHeight = (level / 100) * height;
      const gradient = ctx.createLinearGradient(0, height, 0, 0);
      
      if (isRecording) {
        gradient.addColorStop(0, '#10b981'); // Green
        gradient.addColorStop(0.7, '#f59e0b'); // Yellow
        gradient.addColorStop(1, '#ef4444'); // Red
      } else {
        gradient.addColorStop(0, '#9ca3af'); // Gray
        gradient.addColorStop(1, '#6b7280'); // Darker gray
      }

      ctx.fillStyle = gradient;
      ctx.fillRect(0, height - levelHeight, width, levelHeight);

      // Draw peak indicator
      if (peak > 0 && isRecording) {
        const peakY = height - (peak / 100) * height;
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(0, peakY - 2, width, 4);
      }

      if (isRecording) {
        animationRef.current = requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [level, peak, isRecording]);

  return (
    <div className={cn('relative', className)}>
      <canvas
        ref={canvasRef}
        width={20}
        height={100}
        className="w-5 h-25 rounded-sm border border-gray-300"
      />
      <div className="absolute -bottom-6 left-1/2 transform -translate-x-1/2 text-xs text-gray-500">
        {Math.round(level)}%
      </div>
    </div>
  );
}

// Multi-bar level meter for more visual appeal
interface MultiLevelMeterProps {
  level: number;
  peak?: number;
  isRecording?: boolean;
  bars?: number;
  className?: string;
}

export function MultiLevelMeter({ 
  level, 
  peak = 0, 
  isRecording = false, 
  bars = 10,
  className 
}: MultiLevelMeterProps) {
  const activeBars = Math.ceil((level / 100) * bars);
  const peakBar = Math.ceil((peak / 100) * bars);

  return (
    <div className={cn('flex items-end space-x-1', className)}>
      {Array.from({ length: bars }, (_, i) => {
        const barIndex = i + 1;
        const isActive = barIndex <= activeBars;
        const isPeak = barIndex === peakBar;
        
        let barColor = 'bg-gray-300';
        
        if (isRecording && isActive) {
          if (barIndex <= bars * 0.6) {
            barColor = 'bg-green-500';
          } else if (barIndex <= bars * 0.8) {
            barColor = 'bg-yellow-500';
          } else {
            barColor = 'bg-red-500';
          }
        }

        if (isPeak && isRecording) {
          barColor = 'bg-red-600';
        }

        const height = `${((barIndex / bars) * 100)}%`;

        return (
          <div
            key={i}
            className={cn(
              'w-2 transition-all duration-100 rounded-t-sm',
              barColor,
              isRecording && isActive && 'animate-pulse'
            )}
            style={{ height: isActive ? height : '4px' }}
          />
        );
      })}
    </div>
  );
}
