<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Transaction;
use App\Models\Attendance;
use Illuminate\Http\Request;
use Carbon\Carbon;

class ReportController extends Controller
{
    public function index(Request $request)
    {
        // 1. Student Enrollment
        $totalStudents = User::where('role', 'student')->count();

        // 2. Active Teachers
        $totalTeachers = User::where('role', 'teacher')->count();

        // 3. Total Revenue
        $totalRevenue = Transaction::sum('amount');

        // 4. Pending Fees (Placeholder logic - assuming a target fee per student)
        // Let's assume a target fee of 25000 per student for now
        $targetFeePerStudent = 25000;
        $totalTargetRevenue = $totalStudents * $targetFeePerStudent;
        $pendingFees = max(0, $totalTargetRevenue - $totalRevenue);

        // 5. Attendance Rate
        $today = Carbon::today()->toDateString();
        $totalAttendanceRecords = Attendance::where('date', $today)->count();
        if ($totalAttendanceRecords > 0) {
            $presentCount = Attendance::where('date', $today)->where('status', 'present')->count();
            $attendanceRate = round(($presentCount / $totalAttendanceRecords) * 100);
        } else {
            $attendanceRate = 0;
        }

        // 6. New Admissions (In the last 30 days)
        $newAdmissions = User::where('role', 'student')
            ->where('created_at', '>=', Carbon::now()->subDays(30))
            ->count();

        // 7. Recent Activity (optional month=YYYY-MM or from_date/to_date=YYYY-MM-DD filter)
        $month = $request->query('month');
        $fromDate = $request->query('from_date');
        $toDate = $request->query('to_date');
        $hasFilter = !empty($month) || !empty($fromDate) || !empty($toDate);

        $txQuery = Transaction::query()->latest();
        $studentQuery = User::where('role', 'student')->latest();

        if (!empty($month) && preg_match('/^\d{4}-\d{2}$/', $month)) {
            $start = Carbon::createFromFormat('Y-m', $month)->startOfMonth();
            $end = (clone $start)->endOfMonth();
            $txQuery->whereBetween('created_at', [$start, $end]);
            $studentQuery->whereBetween('created_at', [$start, $end]);
        } else {
            if (!empty($fromDate)) {
                $start = Carbon::parse($fromDate)->startOfDay();
                $txQuery->where('created_at', '>=', $start);
                $studentQuery->where('created_at', '>=', $start);
            }
            if (!empty($toDate)) {
                $end = Carbon::parse($toDate)->endOfDay();
                $txQuery->where('created_at', '<=', $end);
                $studentQuery->where('created_at', '<=', $end);
            }
        }

        $limit = $hasFilter ? 50 : 15;

        $recentTransactions = $txQuery->take($limit)->get()->map(function ($t) {
            return [
                'id' => 'tx-' . $t->id,
                'type' => 'payment',
                'title' => 'Fee Payment Received',
                'description' => $t->name . ' paid ₹' . number_format($t->amount),
                'time' => $t->created_at ? $t->created_at->diffForHumans() : '',
                'date' => $t->created_at ? $t->created_at->toDateString() : ($t->date ?? ''),
                'timestamp' => $t->created_at ? $t->created_at->timestamp : 0,
                'icon' => 'currency-inr',
                'color' => 'bg-green-500'
            ];
        });

        $recentStudents = $studentQuery->take($limit)->get()->map(function ($s) {
            return [
                'id' => 'st-' . $s->id,
                'type' => 'enrollment',
                'title' => 'New Student Enrolled',
                'description' => $s->name . ' - ' . ($s->category ?? 'General'),
                'time' => $s->created_at ? $s->created_at->diffForHumans() : '',
                'date' => $s->created_at ? $s->created_at->toDateString() : '',
                'timestamp' => $s->created_at ? $s->created_at->timestamp : 0,
                'icon' => 'account-plus',
                'color' => 'bg-blue-500'
            ];
        });

        $recentActivity = $recentTransactions
            ->concat($recentStudents)
            ->sortByDesc('timestamp')
            ->values()
            ->take($limit);

        return response()->json([
            'overview' => [
                ['id' => '1', 'title' => 'Student Enrollment', 'value' => (string) $totalStudents, 'icon' => 'account-group', 'color' => 'bg-blue-500'],
                ['id' => '2', 'title' => 'Total Revenue', 'value' => '₹' . number_format($totalRevenue), 'icon' => 'currency-inr', 'color' => 'bg-green-500'],
                ['id' => '3', 'title' => 'Pending Fees', 'value' => '₹' . number_format($pendingFees), 'icon' => 'alert-circle', 'color' => 'bg-orange-500'],
                ['id' => '4', 'title' => 'Active Teachers', 'value' => (string) $totalTeachers, 'icon' => 'account-tie', 'color' => 'bg-purple-500'],
                ['id' => '5', 'title' => 'Attendance Rate', 'value' => $attendanceRate . '%', 'icon' => 'check-circle', 'color' => 'bg-teal-500'],
                ['id' => '6', 'title' => 'New Admissions', 'value' => (string) $newAdmissions, 'icon' => 'account-plus', 'color' => 'bg-pink-500'],
            ],
            'recentActivity' => $recentActivity
        ]);
    }
}
