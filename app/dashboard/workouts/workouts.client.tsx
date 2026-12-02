'use client';

import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Panel } from '@/components/dashboard/charts/shadcn-charts';
import { formatDateKey } from '@/lib/time/berlin';

type WorkoutStats = {
  workout_type: string;
  count: number;
  total_duration_min: number;
  total_distance_km: number;
};

type WorkoutHeatmapDay = {
  date: string;
  duration_min: number;
  workouts: { type: string; duration_min: number }[];
};

type WorkoutsClientProps = {
  workoutTypes: string[];
  workoutStats: WorkoutStats[];
  workoutHeatmap: WorkoutHeatmapDay[];
  currentStreak?: number;
  longestStreak?: number;
  personalRecords?: {
    longestRun?: { distance_km: number; date: string };
    fastestPace?: { pace_min_per_km: number; date: string };
    mostWorkoutsWeek?: { count: number; week: string };
  };
};

export default function WorkoutsClient({
  workoutTypes,
  workoutStats,
  workoutHeatmap,
  currentStreak = 0,
  longestStreak = 0,
  personalRecords,
}: WorkoutsClientProps) {
  // Get all workout types for tabs
  const allTypes = ['all', ...workoutTypes];

  // Filter heatmap by workout type
  const getFilteredHeatmap = (type: string) => {
    if (type === 'all') return workoutHeatmap;

    return workoutHeatmap.map((day) => ({
      ...day,
      workouts: day.workouts.filter((w) => w.type === type),
      duration_min: day.workouts
        .filter((w) => w.type === type)
        .reduce((sum, w) => sum + w.duration_min, 0),
    }));
  };

  // Get stats for specific type
  const getStatsForType = (type: string) => {
    if (type === 'all') return workoutStats;
    return workoutStats.filter((s) => s.workout_type === type);
  };

  return (
    <div className='space-y-6'>
      {/* Streaks and Records Section */}
      {(currentStreak > 0 || personalRecords) && (
        <div className='grid grid-cols-2 gap-4 md:grid-cols-4'>
          {currentStreak > 0 && (
            <Card>
              <CardHeader className='pb-2'>
                <CardDescription>Current Streak</CardDescription>
              </CardHeader>
              <CardContent>
                <CardTitle className='flex items-center gap-2 text-3xl'>
                  {currentStreak}
                  <span className='text-2xl'>🔥</span>
                </CardTitle>
                <p className='text-muted-foreground mt-1 text-xs'>
                  {currentStreak === 1 ? 'day' : 'days'}
                </p>
              </CardContent>
            </Card>
          )}

          {longestStreak > 0 && (
            <Card>
              <CardHeader className='pb-2'>
                <CardDescription>Longest Streak</CardDescription>
              </CardHeader>
              <CardContent>
                <CardTitle className='flex items-center gap-2 text-3xl'>
                  {longestStreak}
                  <span className='text-2xl'>⭐</span>
                </CardTitle>
                <p className='text-muted-foreground mt-1 text-xs'>
                  {longestStreak === 1 ? 'day' : 'days'}
                </p>
              </CardContent>
            </Card>
          )}

          {personalRecords?.longestRun && (
            <Card>
              <CardHeader className='pb-2'>
                <div className='flex items-center gap-2'>
                  <CardDescription>Longest Run</CardDescription>
                  <Badge variant='success'>PR</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <CardTitle className='text-3xl'>
                  {personalRecords.longestRun.distance_km.toFixed(1)}
                  <span className='text-muted-foreground ml-1 text-lg'>km</span>
                </CardTitle>
                <p className='text-muted-foreground mt-1 text-xs'>
                  {formatDateKey(personalRecords.longestRun.date)}
                </p>
              </CardContent>
            </Card>
          )}

          {personalRecords?.fastestPace && (
            <Card>
              <CardHeader className='pb-2'>
                <div className='flex items-center gap-2'>
                  <CardDescription>Fastest Pace</CardDescription>
                  <Badge variant='success'>PR</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <CardTitle className='text-3xl'>
                  {personalRecords.fastestPace.pace_min_per_km.toFixed(1)}
                  <span className='text-muted-foreground ml-1 text-lg'>
                    min/km
                  </span>
                </CardTitle>
                <p className='text-muted-foreground mt-1 text-xs'>
                  {formatDateKey(personalRecords.fastestPace.date)}
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Tabs for workout types */}
      <Tabs defaultValue='all' className='w-full'>
        {/* One tab per workout type, each with a count, outgrows a phone:
            scroll the bar instead of widening the page. */}
        <TabsList className='max-w-full justify-start overflow-x-auto'>
          {allTypes.map((type) => (
            <TabsTrigger key={type} value={type} className='capitalize'>
              {type}
              {type !== 'all' && (
                <Badge variant='secondary' className='ml-2'>
                  {workoutStats.find((s) => s.workout_type === type)?.count ||
                    0}
                </Badge>
              )}
            </TabsTrigger>
          ))}
        </TabsList>

        {allTypes.map((type) => {
          const filteredHeatmap = getFilteredHeatmap(type);
          const filteredStats = getStatsForType(type);

          return (
            <TabsContent key={type} value={type} className='mt-4 space-y-4'>
              {/* Activity Heatmap */}
              <Panel title='Activity Heatmap'>
                <div className='grid grid-cols-10 gap-1'>
                  {filteredHeatmap.map(
                    ({ date, duration_min, workouts }, i) => {
                      const max = Math.max(
                        1,
                        ...filteredHeatmap.map((d) => d.duration_min)
                      );
                      const opacity =
                        duration_min === 0
                          ? 0.2
                          : Math.max(0.3, Math.min(1, duration_min / max));
                      const bgClass =
                        duration_min === 0
                          ? 'bg-neutral-500'
                          : 'bg-[color:var(--chart-1)]';

                      return (
                        <div
                          key={`${date}-${i}`}
                          className='group relative h-4 w-4 cursor-pointer rounded-sm'
                        >
                          <div
                            className={`absolute inset-0 rounded-sm ${bgClass}`}
                            style={{ opacity }}
                          />

                          {duration_min > 0 && workouts.length > 0 && (
                            <div className='pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 hidden -translate-x-1/2 group-hover:block'>
                              <div className='rounded border border-gray-200 bg-white px-2.5 py-1.5 text-xs whitespace-nowrap text-black shadow-xl'>
                                <div className='font-semibold'>{date}</div>
                                <div className='text-black'>
                                  {workouts
                                    .map(
                                      (w) =>
                                        `${w.duration_min} min ${w.type.charAt(0).toUpperCase() + w.type.slice(1)}`
                                    )
                                    .join(', ')}
                                </div>
                                <div className='absolute top-full left-1/2 -mt-px -translate-x-1/2'>
                                  <div className='border-4 border-transparent border-t-white'></div>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    }
                  )}
                </div>
              </Panel>

              {/* Workout Stats KPIs */}
              <div className='grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-6'>
                {filteredStats.map((stat) => {
                  const typeName =
                    stat.workout_type.charAt(0).toUpperCase() +
                    stat.workout_type.slice(1);
                  return (
                    <Card key={stat.workout_type}>
                      <CardHeader className='pb-2'>
                        <CardDescription>{typeName} Sessions</CardDescription>
                        <CardTitle className='text-4xl'>{stat.count}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className='text-muted-foreground text-sm'>
                          {stat.total_duration_min > 0 &&
                            `${Math.round(stat.total_duration_min)} min total`}
                          {stat.total_distance_km > 0 &&
                            ` • ${stat.total_distance_km.toFixed(1)} km`}
                        </p>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </TabsContent>
          );
        })}
      </Tabs>
    </div>
  );
}
