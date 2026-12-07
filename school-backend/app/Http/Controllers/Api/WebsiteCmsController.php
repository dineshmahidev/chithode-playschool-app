<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SiteContent;
use App\Models\User;
use App\Services\ExpoNotificationService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;

class WebsiteCmsController extends Controller
{
    /**
     * Website Admin/Staff login (supports email or username).
     */
    public function login(Request $request)
    {
        $request->validate([
            'password' => 'required|string',
        ]);

        $loginId = $request->input('email') ?: $request->input('username');
        if (!$loginId) {
            return response()->json(['message' => 'Email or username is required'], 422);
        }

        $user = User::where('email', $loginId)
            ->orWhere('username', $loginId)
            ->first();

        if (!$user || !Hash::check($request->password, $user->password)) {
            return response()->json(['message' => 'Invalid credentials'], 401);
        }

        if (!in_array($user->role, ['admin', 'teacher'])) {
            return response()->json(['message' => 'Unauthorized: Admin or Staff access required'], 403);
        }

        $token = $user->createToken('web_admin_token')->plainTextToken;

        return response()->json([
            'token' => $token,
            'access_token' => $token,
            'token_type' => 'Bearer',
            'user' => $user,
        ]);
    }

    public function user(Request $request)
    {
        return response()->json($request->user());
    }

    public function logout(Request $request)
    {
        $request->user()?->currentAccessToken()?->delete();
        return response()->json(['message' => 'Logged out']);
    }

    /**
     * Public: Get all website CMS sections.
     */
    public function index()
    {
        $contents = SiteContent::where('section', '!=', '_traffic')->get()->mapWithKeys(function ($item) {
            return [$item->section => json_decode($item->data, true)];
        });

        return response()->json($contents);
    }

    /**
     * Protected (Admin): Update one or more website CMS sections.
     */
    public function update(Request $request)
    {
        if ($request->user()->role !== 'admin') {
            return response()->json(['message' => 'Only admins can update website CMS content'], 403);
        }

        $data = $request->all();

        foreach ($data as $section => $content) {
            if (!is_string($section) || $section === '') {
                continue;
            }

            $processed = $this->processContentImages($content, $request);

            SiteContent::updateOrCreate(
                ['section' => $section],
                ['data' => json_encode($processed)]
            );
        }

        return response()->json(['message' => 'Successfully updated site content']);
    }

    /**
     * Protected (Admin): Upload a single image (multipart file or base64) for CMS.
     */
    public function uploadImage(Request $request)
    {
        if ($request->user()->role !== 'admin') {
            return response()->json(['message' => 'Only admins can upload CMS images'], 403);
        }

        if ($request->hasFile('image')) {
            $request->validate([
                'image' => 'required|image|max:5120',
            ]);
            $file = $request->file('image');
            $filename = 'img_' . uniqid() . '.' . ($file->getClientOriginalExtension() ?: 'png');
            $uploadPath = public_path('uploads');
            if (!file_exists($uploadPath)) {
                mkdir($uploadPath, 0777, true);
            }
            $file->move($uploadPath, $filename);

            return response()->json([
                'url' => $request->root() . '/uploads/' . $filename,
            ]);
        }

        $base64 = $request->input('image');
        if (is_string($base64) && strpos($base64, 'data:image/') === 0) {
            $url = $this->saveBase64Image($base64, $request);
            return response()->json(['url' => $url]);
        }

        return response()->json(['message' => 'No valid image provided'], 422);
    }

    /**
     * Protected (Admin): List already-uploaded CMS images in public/uploads.
     */
    public function listMedia(Request $request)
    {
        if ($request->user()->role !== 'admin') {
            return response()->json(['message' => 'Only admins can view CMS media'], 403);
        }

        $uploadPath = public_path('uploads');
        if (!is_dir($uploadPath)) {
            return response()->json(['media' => []]);
        }

        $allowedExt = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'];
        $files = [];
        foreach (scandir($uploadPath) as $file) {
            if ($file === '.' || $file === '..') continue;
            $full = $uploadPath . '/' . $file;
            if (!is_file($full)) continue;
            $ext = strtolower(pathinfo($file, PATHINFO_EXTENSION));
            if (!in_array($ext, $allowedExt)) continue;

            $mtime = filemtime($full) ?: time();
            $files[] = [
                'name' => $file,
                'url' => $request->root() . '/uploads/' . $file,
                'size' => filesize($full) ?: 0,
                'updated_at' => date('Y-m-d H:i:s', $mtime),
                '_mtime' => $mtime,
            ];
        }

        usort($files, fn($a, $b) => $b['_mtime'] <=> $a['_mtime']);
        $media = array_map(function ($item) {
            unset($item['_mtime']);
            return $item;
        }, $files);

        return response()->json(['media' => $media]);
    }

    /**
     * Public: Track a website page visit.
     */
    public function trackVisit(Request $request)
    {
        $page = substr((string) ($request->input('page') ?: '/'), 0, 120);
        $visitorId = substr((string) ($request->input('visitor_id') ?: $request->ip() ?: 'anon'), 0, 80);
        $today = date('Y-m-d');

        $record = SiteContent::where('section', '_traffic')->first();
        $stats = $record ? json_decode($record->data, true) : [];
        if (!is_array($stats)) $stats = [];

        $stats['total_views'] = (int) ($stats['total_views'] ?? 0) + 1;
        $stats['last_visit_at'] = now()->toDateTimeString();

        $pages = is_array($stats['pages'] ?? null) ? $stats['pages'] : [];
        $pages[$page] = (int) ($pages[$page] ?? 0) + 1;
        $stats['pages'] = $pages;

        $daily = is_array($stats['daily'] ?? null) ? $stats['daily'] : [];
        if (!isset($daily[$today]) || !is_array($daily[$today])) {
            $daily[$today] = ['views' => 0, 'visitors' => []];
        }
        $daily[$today]['views'] = (int) ($daily[$today]['views'] ?? 0) + 1;
        $dayVisitors = is_array($daily[$today]['visitors'] ?? null) ? $daily[$today]['visitors'] : [];
        if (!in_array($visitorId, $dayVisitors) && count($dayVisitors) < 5000) {
            $dayVisitors[] = $visitorId;
        }
        $daily[$today]['visitors'] = $dayVisitors;

        // Keep last 30 days only
        ksort($daily);
        if (count($daily) > 30) {
            $daily = array_slice($daily, -30, 30, true);
        }
        $stats['daily'] = $daily;

        SiteContent::updateOrCreate(
            ['section' => '_traffic'],
            ['data' => json_encode($stats)]
        );

        return response()->json(['ok' => true]);
    }

    /**
     * Protected (Admin & Staff): Return aggregated website traffic stats.
     */
    public function trafficStats(Request $request)
    {
        if (!in_array($request->user()->role, ['admin', 'teacher'])) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $record = SiteContent::where('section', '_traffic')->first();
        $stats = $record ? json_decode($record->data, true) : [];
        if (!is_array($stats)) $stats = [];

        $today = date('Y-m-d');
        $dailyMap = is_array($stats['daily'] ?? null) ? $stats['daily'] : [];

        $todayViews = (int) ($dailyMap[$today]['views'] ?? 0);
        $todayVisitors = is_array($dailyMap[$today]['visitors'] ?? null) ? count($dailyMap[$today]['visitors']) : 0;

        $weekViews = 0;
        $weekVisitors = 0;
        $monthViews = 0;
        $last7Days = [];

        for ($i = 29; $i >= 0; $i--) {
            $d = date('Y-m-d', strtotime("-{$i} days"));
            $dViews = (int) ($dailyMap[$d]['views'] ?? 0);
            $dVisitors = is_array($dailyMap[$d]['visitors'] ?? null) ? count($dailyMap[$d]['visitors']) : 0;
            $monthViews += $dViews;
            if ($i < 7) {
                $weekViews += $dViews;
                $weekVisitors += $dVisitors;
                $last7Days[] = [
                    'date' => $d,
                    'label' => date('D', strtotime($d)),
                    'views' => $dViews,
                    'visitors' => $dVisitors,
                ];
            }
        }

        $pages = is_array($stats['pages'] ?? null) ? $stats['pages'] : [];
        arsort($pages);
        $topPages = [];
        foreach (array_slice($pages, 0, 6, true) as $p => $v) {
            $topPages[] = ['page' => $p, 'views' => (int) $v];
        }

        return response()->json([
            'total_views' => (int) ($stats['total_views'] ?? 0),
            'today_views' => $todayViews,
            'today_visitors' => $todayVisitors,
            'week_views' => $weekViews,
            'week_visitors' => $weekVisitors,
            'month_views' => $monthViews,
            'last_visit_at' => $stats['last_visit_at'] ?? null,
            'daily' => $last7Days,
            'top_pages' => $topPages,
        ]);
    }

    /**
     * Public: Submit a website enquiry or admission form, save to CMS, and trigger push notifications.
     */
    public function submitEnquiry(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'phone' => 'required|string|max:30',
        ]);

        $enquiry = $request->all();
        $isAdmission = ($enquiry['type'] ?? '') === 'admission'
            || stripos($enquiry['subject'] ?? '', 'admission') !== false
            || !empty($enquiry['studentName'])
            || !empty($enquiry['program']);

        $type = $isAdmission ? 'admission' : 'enquiry';

        $siteContent = SiteContent::where('section', 'enquiry')->first();
        $enquirySection = $siteContent ? json_decode($siteContent->data, true) : [];
        if (!is_array($enquirySection)) {
            $enquirySection = [];
        }

        $submissions = isset($enquirySection['submissions']) && is_array($enquirySection['submissions'])
            ? $enquirySection['submissions']
            : [];

        $newSubmission = array_merge([
            'id' => (string) (time() . rand(10, 99)),
            'date' => date('Y-m-d'),
            'created_at' => now()->toDateTimeString(),
            'type' => $type,
            'status' => 'New',
            'remarks' => '',
        ], $enquiry);

        $newSubmission['type'] = $type;

        array_unshift($submissions, $newSubmission);
        $enquirySection['submissions'] = $submissions;

        SiteContent::updateOrCreate(
            ['section' => 'enquiry'],
            ['data' => json_encode($enquirySection)]
        );

        // Trigger push notification to Admin & Staff (Teachers)
        try {
            $pushService = app(ExpoNotificationService::class);
            if ($isAdmission) {
                $studentLabel = $newSubmission['studentName'] ?? $newSubmission['name'];
                $programLabel = $newSubmission['program'] ?? 'Playschool';
                $title = 'New Website Admission!';
                $body = "{$studentLabel} ({$programLabel}) - Parent: {$newSubmission['name']} ({$newSubmission['phone']})";
            } else {
                $title = 'New Website Enquiry!';
                $body = "{$newSubmission['name']} ({$newSubmission['phone']}): " . ($newSubmission['subject'] ?? 'General Enquiry');
            }

            $payload = [
                'screen' => 'admissionsEnquiries',
                'type' => $type,
                'id' => $newSubmission['id'],
            ];

            $pushService->notifyRole('admin', $title, $body, $payload);
            $pushService->notifyRole('teacher', $title, $body, $payload);
        } catch (\Throwable $e) {
            Log::error('Website enquiry push notification failed: ' . $e->getMessage());
        }

        return response()->json([
            'message' => $isAdmission ? 'Admission submitted successfully' : 'Enquiry submitted successfully',
            'submission' => $newSubmission,
        ], 201);
    }

    /**
     * Protected (Admin & Staff): List all website enquiries and admissions.
     */
    public function enquiries(Request $request)
    {
        if (!in_array($request->user()->role, ['admin', 'teacher'])) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $siteContent = SiteContent::where('section', 'enquiry')->first();
        $enquirySection = $siteContent ? json_decode($siteContent->data, true) : [];
        $submissions = isset($enquirySection['submissions']) && is_array($enquirySection['submissions'])
            ? $enquirySection['submissions']
            : [];

        return response()->json(['submissions' => $submissions]);
    }

    /**
     * Protected (Admin & Staff): Update status and remarks for an enquiry or admission.
     */
    public function updateEnquiry(Request $request, $id)
    {
        if (!in_array($request->user()->role, ['admin', 'teacher'])) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $validated = $request->validate([
            'status' => 'nullable|string|max:50',
            'remarks' => 'nullable|string|max:2000',
        ]);

        $siteContent = SiteContent::where('section', 'enquiry')->first();
        $enquirySection = $siteContent ? json_decode($siteContent->data, true) : [];
        $submissions = isset($enquirySection['submissions']) && is_array($enquirySection['submissions'])
            ? $enquirySection['submissions']
            : [];

        $updatedItem = null;
        foreach ($submissions as &$sub) {
            if ((string) ($sub['id'] ?? '') === (string) $id) {
                if (array_key_exists('status', $validated) && $validated['status'] !== null) {
                    $sub['status'] = $validated['status'];
                }
                if (array_key_exists('remarks', $validated)) {
                    $sub['remarks'] = $validated['remarks'] ?? '';
                }
                $sub['updated_by'] = $request->user()->name;
                $sub['updated_at'] = now()->toDateTimeString();
                $updatedItem = $sub;
                break;
            }
        }
        unset($sub);

        if (!$updatedItem) {
            return response()->json(['message' => 'Submission not found'], 404);
        }

        $enquirySection['submissions'] = $submissions;
        SiteContent::updateOrCreate(
            ['section' => 'enquiry'],
            ['data' => json_encode($enquirySection)]
        );

        return response()->json([
            'message' => 'Updated successfully',
            'submission' => $updatedItem,
        ]);
    }

    /**
     * Protected (Admin): Delete an enquiry/admission submission.
     */
    public function deleteEnquiry(Request $request, $id)
    {
        if ($request->user()->role !== 'admin') {
            return response()->json(['message' => 'Only admins can delete submissions'], 403);
        }

        $siteContent = SiteContent::where('section', 'enquiry')->first();
        $enquirySection = $siteContent ? json_decode($siteContent->data, true) : [];
        $submissions = isset($enquirySection['submissions']) && is_array($enquirySection['submissions'])
            ? $enquirySection['submissions']
            : [];

        $filtered = array_values(array_filter($submissions, function ($sub) use ($id) {
            return (string) ($sub['id'] ?? '') !== (string) $id;
        }));

        $enquirySection['submissions'] = $filtered;
        SiteContent::updateOrCreate(
            ['section' => 'enquiry'],
            ['data' => json_encode($enquirySection)]
        );

        return response()->json(['message' => 'Deleted successfully']);
    }

    private function processContentImages($content, Request $request)
    {
        if (is_array($content)) {
            foreach ($content as $key => &$value) {
                if (is_array($value)) {
                    $value = $this->processContentImages($value, $request);
                } elseif (is_string($value) && strpos($value, 'data:image/') === 0) {
                    $value = $this->saveBase64Image($value, $request);
                }
            }
        }
        return $content;
    }

    private function saveBase64Image(string $base64String, Request $request): string
    {
        try {
            $parts = explode(',', $base64String);
            if (count($parts) < 2) {
                return $base64String;
            }

            $data = base64_decode($parts[1]);
            $extension = 'png';
            if (preg_match('/^data:image\/([a-zA-Z0-9+]+);base64/', $base64String, $matches)) {
                $extension = $matches[1] === 'jpeg' ? 'jpg' : $matches[1];
            }

            $filename = 'img_' . uniqid() . '.' . $extension;
            $uploadPath = public_path('uploads');

            if (!file_exists($uploadPath)) {
                mkdir($uploadPath, 0777, true);
            }

            file_put_contents($uploadPath . '/' . $filename, $data);

            return $request->root() . '/uploads/' . $filename;
        } catch (\Throwable $e) {
            Log::error('Website CMS image upload failed: ' . $e->getMessage());
            return $base64String;
        }
    }
}
