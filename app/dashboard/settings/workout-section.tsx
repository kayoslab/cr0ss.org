'use client';

import type React from 'react';
import { useState } from 'react';
import { Label } from '@/components/ui/label';
import {
  Card,
  Field,
  NumField,
  SelectField,
  Spinner,
} from '@/app/dashboard/settings/fields';
import type { WorkoutPayload } from '@/app/dashboard/settings/types';
import {
  blurOnMouseDown,
  cls,
  jfetch,
  makeFormHotkeys,
  mkNumberKeydownHandler,
} from '@/app/dashboard/settings/utils';

type WorkoutSectionProps = {
  secret: string;
  secretOK: boolean;
  todayStr: string;
  onMessage: (msg: string | null) => void;
};

export function WorkoutSection({
  secret,
  secretOK,
  todayStr,
  onMessage,
}: WorkoutSectionProps) {
  const [savingWorkout, setSavingWorkout] = useState(false);

  // workout form - common fields
  const [workoutDate, setWorkoutDate] = useState<string>(todayStr);
  const [workoutType, setWorkoutType] =
    useState<WorkoutPayload['workout_type']>('running');
  const [durationMin, setDurationMin] = useState<number>(0);
  const [intensity, setIntensity] =
    useState<WorkoutPayload['intensity']>('moderate');
  const [perceivedEffort, setPerceivedEffort] = useState<number>(5);
  const [workoutNotes, setWorkoutNotes] = useState<string>('');

  // workout form - type-specific fields (stored in details)
  const [distanceKm, setDistanceKm] = useState<number>(0);
  const [elevationGainM, setElevationGainM] = useState<number>(0);
  const [paceSec, setPaceSec] = useState<number>(0);
  const [avgHeartRate, setAvgHeartRate] = useState<number>(0);

  // rowing-specific
  const [distanceM, setDistanceM] = useState<number>(0);
  const [strokes, setStrokes] = useState<number>(0);
  const [avgPower, setAvgPower] = useState<number>(0);

  // climbing-specific
  const [grade, setGrade] = useState<string>('');
  const [pitches, setPitches] = useState<number>(0);
  const [climbingStyle, setClimbingStyle] = useState<string>('lead');
  const [location, setLocation] = useState<string>('');
  const [indoor, setIndoor] = useState<boolean>(true);

  // bouldering-specific
  const [problems, setProblems] = useState<number>(0);
  const [maxGrade, setMaxGrade] = useState<string>('');
  const [sends, setSends] = useState<number>(0);

  // strength-specific
  const [exercisesJson, setExercisesJson] = useState<string>('');

  async function submitWorkout(e?: React.FormEvent) {
    e?.preventDefault();
    if (!secretOK) return onMessage('Enter a valid secret first.');
    setSavingWorkout(true);
    try {
      const details: Record<string, string | number | boolean | object> = {};

      // Build details object based on workout type
      if (workoutType === 'running') {
        if (distanceKm > 0) details.distance_km = distanceKm;
        if (elevationGainM > 0) details.elevation_gain_m = elevationGainM;
        if (paceSec > 0) details.avg_pace_sec_per_km = paceSec;
        if (avgHeartRate > 0) details.avg_heart_rate = avgHeartRate;
      } else if (workoutType === 'rowing') {
        if (distanceM > 0) details.distance_m = distanceM;
        if (strokes > 0) details.strokes = strokes;
        if (avgPower > 0) details.avg_power_watts = avgPower;
        if (avgHeartRate > 0) details.avg_heart_rate = avgHeartRate;
      } else if (workoutType === 'cycling') {
        if (distanceKm > 0) details.distance_km = distanceKm;
        if (elevationGainM > 0) details.elevation_gain_m = elevationGainM;
        if (avgHeartRate > 0) details.avg_heart_rate = avgHeartRate;
      } else if (workoutType === 'hiking') {
        if (distanceKm > 0) details.distance_km = distanceKm;
        if (elevationGainM > 0) details.elevation_gain_m = elevationGainM;
        if (location) details.location = location;
      } else if (workoutType === 'climbing') {
        if (grade) details.grade = grade;
        if (pitches > 0) details.pitches = pitches;
        if (climbingStyle) details.style = climbingStyle;
        if (location) details.location = location;
        details.indoor = indoor;
      } else if (workoutType === 'bouldering') {
        if (problems > 0) details.problems = problems;
        if (maxGrade) details.max_grade = maxGrade;
        if (sends > 0) details.sends = sends;
        details.indoor = indoor;
        if (location) details.location = location;
      } else if (workoutType === 'strength') {
        if (exercisesJson) {
          try {
            details.exercises = JSON.parse(exercisesJson);
          } catch {
            onMessage('Invalid JSON in exercises field');
            setSavingWorkout(false);
            return;
          }
        }
      }

      const payload: WorkoutPayload = {
        date: workoutDate,
        workout_type: workoutType,
        duration_min: Number(durationMin) || 0,
        intensity,
        perceived_effort:
          perceivedEffort > 0 ? Number(perceivedEffort) : undefined,
        details: Object.keys(details).length > 0 ? details : undefined,
        notes: workoutNotes || undefined,
      };

      const res = await jfetch(
        '/api/habits/workout',
        { method: 'POST', body: JSON.stringify(payload) },
        secret
      );
      if (res.ok) {
        onMessage(
          `${workoutType.charAt(0).toUpperCase() + workoutType.slice(1)} logged.`
        );
        // Reset common fields
        setDurationMin(0);
        setWorkoutNotes('');
        setIntensity('moderate');
        setPerceivedEffort(5);
        // Reset type-specific fields
        setDistanceKm(0);
        setElevationGainM(0);
        setPaceSec(0);
        setAvgHeartRate(0);
        setDistanceM(0);
        setStrokes(0);
        setAvgPower(0);
        setGrade('');
        setPitches(0);
        setLocation('');
        setProblems(0);
        setMaxGrade('');
        setSends(0);
        setExercisesJson('');
      } else onMessage(res.error || 'Failed to log workout.');
    } finally {
      setSavingWorkout(false);
    }
  }

  return (
    <Card
      title='Log Workout'
      footer={
        <button
          type='submit'
          form='form-workout'
          {...blurOnMouseDown}
          className='flex items-center gap-2 rounded-full bg-emerald-700 px-4 py-2 text-white hover:bg-emerald-800 disabled:opacity-50'
          disabled={!secretOK || savingWorkout}
        >
          {savingWorkout && <Spinner className='text-foreground/70' />}
          {savingWorkout ? 'Saving…' : 'Save Workout'}
        </button>
      }
    >
      <form
        id='form-workout'
        onSubmit={submitWorkout}
        onKeyDown={makeFormHotkeys(() => submitWorkout())}
        className='grid grid-cols-2 gap-4'
      >
        <Field
          label='Date'
          type='date'
          value={workoutDate}
          onChange={(e) => setWorkoutDate((e.target as HTMLInputElement).value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape')
              (e.currentTarget as HTMLInputElement).blur();
          }}
        />
        <SelectField
          label='Type'
          value={workoutType}
          onChange={(v) => setWorkoutType(v as WorkoutPayload['workout_type'])}
        >
          <option value='running'>Running</option>
          <option value='climbing'>Climbing</option>
          <option value='bouldering'>Bouldering</option>
          <option value='rowing'>Rowing</option>
          <option value='cycling'>Cycling</option>
          <option value='hiking'>Hiking</option>
          <option value='strength'>Strength</option>
          <option value='other'>Other</option>
        </SelectField>
        <NumField
          label='Duration (min)'
          value={durationMin}
          onCommit={setDurationMin}
          onKeyDown={mkNumberKeydownHandler({
            onSubmit: () => submitWorkout(),
            step: 1,
          })}
        />
        <SelectField
          label='Intensity'
          value={intensity || 'moderate'}
          onChange={(v) => setIntensity(v as WorkoutPayload['intensity'])}
        >
          <option value='low'>Low</option>
          <option value='moderate'>Moderate</option>
          <option value='high'>High</option>
          <option value='max'>Max</option>
        </SelectField>
        <NumField
          label='Effort (1-10)'
          value={perceivedEffort}
          onCommit={setPerceivedEffort}
          onKeyDown={mkNumberKeydownHandler({
            onSubmit: () => submitWorkout(),
            step: 1,
          })}
        />

        {/* Running-specific fields */}
        {workoutType === 'running' && (
          <>
            <NumField
              label='Distance (km)'
              value={distanceKm}
              onCommit={setDistanceKm}
              onKeyDown={mkNumberKeydownHandler({
                onSubmit: () => submitWorkout(),
                step: 0.5,
              })}
            />
            <NumField
              label='Elevation (m)'
              value={elevationGainM}
              onCommit={setElevationGainM}
              onKeyDown={mkNumberKeydownHandler({
                onSubmit: () => submitWorkout(),
                step: 10,
              })}
            />
            <NumField
              label='Pace (sec/km)'
              value={paceSec}
              onCommit={setPaceSec}
              onKeyDown={mkNumberKeydownHandler({
                onSubmit: () => submitWorkout(),
                step: 5,
              })}
            />
            <NumField
              label='Avg HR (bpm)'
              value={avgHeartRate}
              onCommit={setAvgHeartRate}
              onKeyDown={mkNumberKeydownHandler({
                onSubmit: () => submitWorkout(),
                step: 1,
              })}
            />
          </>
        )}

        {/* Rowing-specific fields */}
        {workoutType === 'rowing' && (
          <>
            <NumField
              label='Distance (m)'
              value={distanceM}
              onCommit={setDistanceM}
              onKeyDown={mkNumberKeydownHandler({
                onSubmit: () => submitWorkout(),
                step: 100,
              })}
            />
            <NumField
              label='Strokes'
              value={strokes}
              onCommit={setStrokes}
              onKeyDown={mkNumberKeydownHandler({
                onSubmit: () => submitWorkout(),
                step: 10,
              })}
            />
            <NumField
              label='Avg Power (W)'
              value={avgPower}
              onCommit={setAvgPower}
              onKeyDown={mkNumberKeydownHandler({
                onSubmit: () => submitWorkout(),
                step: 5,
              })}
            />
            <NumField
              label='Avg HR (bpm)'
              value={avgHeartRate}
              onCommit={setAvgHeartRate}
              onKeyDown={mkNumberKeydownHandler({
                onSubmit: () => submitWorkout(),
                step: 1,
              })}
            />
          </>
        )}

        {/* Cycling-specific fields */}
        {workoutType === 'cycling' && (
          <>
            <NumField
              label='Distance (km)'
              value={distanceKm}
              onCommit={setDistanceKm}
              onKeyDown={mkNumberKeydownHandler({
                onSubmit: () => submitWorkout(),
                step: 1,
              })}
            />
            <NumField
              label='Elevation (m)'
              value={elevationGainM}
              onCommit={setElevationGainM}
              onKeyDown={mkNumberKeydownHandler({
                onSubmit: () => submitWorkout(),
                step: 10,
              })}
            />
            <NumField
              label='Avg HR (bpm)'
              value={avgHeartRate}
              onCommit={setAvgHeartRate}
              onKeyDown={mkNumberKeydownHandler({
                onSubmit: () => submitWorkout(),
                step: 1,
              })}
            />
          </>
        )}

        {/* Hiking-specific fields */}
        {workoutType === 'hiking' && (
          <>
            <NumField
              label='Distance (km)'
              value={distanceKm}
              onCommit={setDistanceKm}
              onKeyDown={mkNumberKeydownHandler({
                onSubmit: () => submitWorkout(),
                step: 0.5,
              })}
            />
            <NumField
              label='Elevation (m)'
              value={elevationGainM}
              onCommit={setElevationGainM}
              onKeyDown={mkNumberKeydownHandler({
                onSubmit: () => submitWorkout(),
                step: 10,
              })}
            />
            <Field
              label='Location'
              type='text'
              value={location}
              onChange={(e) =>
                setLocation((e.target as HTMLInputElement).value)
              }
              onKeyDown={(e) => {
                if (e.key === 'Escape')
                  (e.currentTarget as HTMLInputElement).blur();
              }}
            />
          </>
        )}

        {/* Climbing-specific fields */}
        {workoutType === 'climbing' && (
          <>
            <Field
              label='Grade (e.g. 6b+)'
              type='text'
              value={grade}
              onChange={(e) => setGrade((e.target as HTMLInputElement).value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape')
                  (e.currentTarget as HTMLInputElement).blur();
              }}
            />
            <NumField
              label='Pitches'
              value={pitches}
              onCommit={setPitches}
              onKeyDown={mkNumberKeydownHandler({
                onSubmit: () => submitWorkout(),
                step: 1,
              })}
            />
            <SelectField
              label='Style'
              value={climbingStyle}
              onChange={setClimbingStyle}
            >
              <option value='lead'>Lead</option>
              <option value='top_rope'>Top Rope</option>
              <option value='multi_pitch'>Multi-pitch</option>
            </SelectField>
            <Field
              label='Location'
              type='text'
              value={location}
              onChange={(e) =>
                setLocation((e.target as HTMLInputElement).value)
              }
              onKeyDown={(e) => {
                if (e.key === 'Escape')
                  (e.currentTarget as HTMLInputElement).blur();
              }}
            />
            <div className='flex items-center gap-2'>
              <input
                id='climbing-indoor'
                type='checkbox'
                checked={indoor}
                onChange={(e) => setIndoor(e.target.checked)}
                className='border-input rounded'
              />
              <Label htmlFor='climbing-indoor'>Indoor</Label>
            </div>
          </>
        )}

        {/* Bouldering-specific fields */}
        {workoutType === 'bouldering' && (
          <>
            <NumField
              label='Problems'
              value={problems}
              onCommit={setProblems}
              onKeyDown={mkNumberKeydownHandler({
                onSubmit: () => submitWorkout(),
                step: 1,
              })}
            />
            <Field
              label='Max Grade (e.g. V5)'
              type='text'
              value={maxGrade}
              onChange={(e) =>
                setMaxGrade((e.target as HTMLInputElement).value)
              }
              onKeyDown={(e) => {
                if (e.key === 'Escape')
                  (e.currentTarget as HTMLInputElement).blur();
              }}
            />
            <NumField
              label='Sends'
              value={sends}
              onCommit={setSends}
              onKeyDown={mkNumberKeydownHandler({
                onSubmit: () => submitWorkout(),
                step: 1,
              })}
            />
            <Field
              label='Location/Gym'
              type='text'
              value={location}
              onChange={(e) =>
                setLocation((e.target as HTMLInputElement).value)
              }
              onKeyDown={(e) => {
                if (e.key === 'Escape')
                  (e.currentTarget as HTMLInputElement).blur();
              }}
            />
            <div className='flex items-center gap-2'>
              <input
                id='bouldering-indoor'
                type='checkbox'
                checked={indoor}
                onChange={(e) => setIndoor(e.target.checked)}
                className='border-input rounded'
              />
              <Label htmlFor='bouldering-indoor'>Indoor</Label>
            </div>
          </>
        )}

        {/* Strength-specific fields */}
        {workoutType === 'strength' && (
          <div className='col-span-2'>
            <Label htmlFor='workout-exercises-json'>Exercises (JSON)</Label>
            <textarea
              id='workout-exercises-json'
              value={exercisesJson}
              onChange={(e) => setExercisesJson(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape')
                  (e.currentTarget as HTMLTextAreaElement).blur();
              }}
              className={cls(
                'border-input w-full rounded-md border',
                'bg-card min-h-[80px] px-3 py-2 font-mono text-xs'
              )}
              placeholder='[{"name": "Squat", "sets": 3, "reps": 8, "weight_kg": 100}]'
            />
          </div>
        )}

        <div className='col-span-2'>
          <Label htmlFor='workout-notes'>Notes</Label>
          <textarea
            id='workout-notes'
            value={workoutNotes}
            onChange={(e) => setWorkoutNotes(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape')
                (e.currentTarget as HTMLTextAreaElement).blur();
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                e.preventDefault();
                (document.activeElement as HTMLElement | null)?.blur();
                submitWorkout();
              }
            }}
            className={cls(
              'border-input w-full rounded-md border',
              'bg-card min-h-[60px] px-3 py-2'
            )}
            placeholder='Optional notes about the workout...'
          />
        </div>
      </form>
    </Card>
  );
}
