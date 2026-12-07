<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

use App\Models\Attendance;
use App\Models\User;
use App\Services\ExpoNotificationService;

class AttendanceController extends Controller
{
    protected $notificationService;

    public function __construct(ExpoNotificationService $notificationService)
    {
        $this->notificationService = $notificationService;
    }
    public function index(Request $request)
    {
        $query = Attendance::query();
        if ($request->has('student_id')) {
            $query->where('student_id', $request->student_id);
        }
        if ($request->has('user_role')) {
            $query->where('user_role', $request->user_role);
        }
        if ($request->has('date')) {
            $query->where('date', $request->date);
        }
        return response()->json($query->latest()->get());
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'student_id' => 'required|integer',
            'date' => 'required|date',
            'status' => 'required|in:present,absent,late',
            'in_time' => 'nullable|string',
            'out_time' => 'nullable|string',
            'dropped_by_type' => 'nullable|string',
            'picked_by_type' => 'nullable|string',
            'dropped_by_name' => 'nullable|string',
            'picked_by_name' => 'nullable|string',
            'user_role' => 'nullable|string',
            'remarks' => 'nullable|string',
        ]);

        $attendance = Attendance::updateOrCreate(
            ['student_id' => $request->student_id, 'date' => $request->date],
            $validated
        );

        // Send push notification to the individual student/parent.
        // Each event gets its own clear title so parents can tell them apart (client feedback VI).
        $statusLabel = ucfirst($attendance->status);
        $title = "Attendance Marked: " . $statusLabel;
        $body = "Attendance for " . $attendance->date . " has been marked as " . $statusLabel . ".";

        if ($attendance->status === 'absent') {
            $title = "Marked Absent ⚠️";
            $body = "Attendance for " . $attendance->date . " is marked ABSENT. Please contact the school office if this is incorrect.";
        } elseif ($attendance->out_time) {
            $title = "Checked OUT 👋";
            $body = "Picked up at " . $attendance->out_time
                . ($attendance->picked_by_name ? " by " . $attendance->picked_by_name : "")
                . ($attendance->picked_by_type ? " (" . $attendance->picked_by_type . ")" : "")
                . " on " . $attendance->date . ".";
        } elseif ($attendance->in_time) {
            $title = "Checked IN ✅";
            $body = "Dropped at " . $attendance->in_time
                . ($attendance->dropped_by_name ? " by " . $attendance->dropped_by_name : "")
                . ($attendance->dropped_by_type ? " (" . $attendance->dropped_by_type . ")" : "")
                . " on " . $attendance->date . ".";
        }

        // Distinguish between student and teacher attendance for targeted notifications
        $isTeacher = ($attendance->user_role === 'teacher');
        $isStudent = ($attendance->user_role === 'student' || !$attendance->user_role);

        if ($isTeacher) {
            // Teacher In/Out: Only notify Admins
            $this->notificationService->notifyRole('admin', "Staff Attendance: " . ($attendance->student_name ?: "Teacher #$attendance->student_id"), $body,             [
                'screen' => 'teacherAttendanceReport',
                'student_id' => $attendance->student_id,
                'type' => 'attendance',
            ], 'attendance');
        } elseif ($isStudent) {
            // Student Attendance: Only notify Parent/Student
            $this->notificationService->notifyUser($attendance->student_id, $title, $body, [
                'screen' => 'attendance',
                'student_id' => $attendance->student_id,
            ], 'attendance');
        }

        return response()->json($attendance, 201);
    }

    /**
     * Undo a check-in, a check-out, or the whole day's record.
     * Used by the attendance option popups on the teacher roster.
     */
    public function undo(Request $request)
    {
        $validated = $request->validate([
            'student_id' => 'required|integer',
            'date' => 'required|date',
            'action' => 'required|in:in,out,all',
        ]);

        $attendance = Attendance::where('student_id', $validated['student_id'])
            ->where('date', $validated['date'])
            ->first();

        if (!$attendance) {
            return response()->json(['message' => 'No attendance record for this date'], 404);
        }

        switch ($validated['action']) {
            case 'out':
                // Keep the check-in, only clear the pick-up
                $attendance->update([
                    'out_time' => null,
                    'picked_by_type' => null,
                    'picked_by_name' => null,
                ]);
                break;

            case 'in':
                // A record with a check-out cannot lose its check-in; undo the OUT first
                if ($attendance->out_time) {
                    return response()->json([
                        'message' => 'Undo the check-out before undoing the check-in',
                    ], 422);
                }

                $attendance->delete();
                return response()->json(['message' => 'Check-in undone', 'attendance' => null]);

            case 'all':
                $attendance->delete();
                return response()->json(['message' => 'Attendance undone', 'attendance' => null]);
        }

        return response()->json([
            'message' => 'Check-out undone',
            'attendance' => $attendance->fresh(),
        ]);
    }
}
