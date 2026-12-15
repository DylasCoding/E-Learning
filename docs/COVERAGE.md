# Route inventory and real-mode mapping

Frame ranges follow IMPLEMENTATION_PLAN. Source and action describe the 3d61beb prototype. The last column records the current production branch or shared component. Several prototype states share a single real editor or detail page. Redirects protect demo-only onboarding and example screens. This inventory verifies route wiring only. See TEST_PLAN for execution evidence.

|Route under src/app|Frames|Source|Action / gap|Target|Real entry|
|---|---|---|---|---|---|
|(auth)/_layout.tsx|F001–012/FA|local / child UI|guard|10.2|`Stack / route guard`|
|(auth)/forgot-password.tsx|F001–012/FA|authService|local / read|10.2|`Password recovery`|
|(auth)/guide.tsx|F001–012/FA|useAuthStore|completeOnboarding|10.2|`Redirect href={ROUTES.AUTH.SPLASH}`|
|(auth)/intro.tsx|F001–012/FA|useAuthStore|markIntroSeen|10.2|`Intro`|
|(auth)/login.tsx|F001–012/FA|authService, useAuthStore|setSession, updateOnboardingDraft|10.2|`Login and session`|
|(auth)/permissions.tsx|F001–012/FA|useAuthStore|updateOnboardingDraft|10.2|`Redirect href={ROUTES.AUTH.SPLASH}`|
|(auth)/profile-setup.tsx|F001–012/FA|useAuthStore|updateOnboardingDraft|10.2|`Redirect href={ROUTES.AUTH.SPLASH}`|
|(auth)/register.tsx|F001–012/FA|authService, useAuthStore|setSession, updateOnboardingDraft|10.2|`Student registration`|
|(auth)/role.tsx|F001–012/FA|useAuthStore|updateOnboardingDraft|10.2|`Redirect href={ROUTES.AUTH.SPLASH}`|
|(auth)/school.tsx|F001–012/FA|useAuthStore|updateOnboardingDraft|10.2|`Redirect href={ROUTES.AUTH.SPLASH}`|
|(auth)/splash.tsx|F001–012/FA|useAuthStore|local / read|10.2|`Session restore`|
|(auth)/verify-email.tsx|F001–012/FA|local / child UI|local / read|10.2|`Verify`|
|(lecturer)/(tabs)/_layout.tsx|F051–062|local / child UI|guard|10.3/11.1|`Stack / route guard`|
|(lecturer)/(tabs)/classes.tsx|F051–062|useMockDbStore, useAuthStore, useDevScenarioStore|local / read|10.3/11.1|`ClassList`|
|(lecturer)/(tabs)/grading.tsx|F077|useDevScenarioStore, MockData|local / read|11.3|`WorkList tab`|
|(lecturer)/(tabs)/index.tsx|F051–062|useMockDbStore, useAuthStore, useDevScenarioStore|leaveRequests|10.3/11.1|`ClassList home`|
|(lecturer)/(tabs)/messages.tsx|F087|useMockDbStore, useAuthStore, useDevScenarioStore|markConversationRead|11.6|`Inbox`|
|(lecturer)/(tabs)/profile.tsx|F093–106|local / child UI|local / read|10.2/11.7|`AccountOverview`|
|(lecturer)/_layout.tsx|F051–062|local / child UI|guard|10.3/11.1|`Stack / route guard`|
|(lecturer)/assignments/assign.tsx|F069–082|useMockDbStore, mockData|createAssignment|11.3–4|`WorkForm`|
|(lecturer)/assignments/create-essay.tsx|F069–082|local / child UI|local / read|11.3–4|`WorkForm`|
|(lecturer)/assignments/grade/[id].tsx|F069–082|useMockDbStore, MockData|gradeAssignment|11.3–4|`WorkDetail`|
|(lecturer)/assignments/gradebook/[id].tsx|F069–082|MockData|local / read|11.3–4|`LearningView report`|
|(lecturer)/assignments/list.tsx|F069–082|useMockDbStore, useDevScenarioStore, MockData|local / read|11.3–4|`WorkList`|
|(lecturer)/assignments/question-analysis/[id].tsx|F069–082|MockData|local / read|11.3–4|`WorkDetail`|
|(lecturer)/assignments/question-bank.tsx|F069–082|MockData|local / read|11.3–4|`WorkForm quiz`|
|(lecturer)/assignments/quiz-questions.tsx|F069–082|MockData|local / read|11.3–4|`WorkForm quiz`|
|(lecturer)/assignments/quiz-result/[id].tsx|F069–082|MockData|local / read|11.3–4|`WorkDetail`|
|(lecturer)/assignments/quiz-setup.tsx|F069–082|local / child UI|local / read|11.3–4|`WorkForm quiz`|
|(lecturer)/assignments/return.tsx|F069–082|useMockDbStore, MockData|gradeAssignment|11.3–4|`WorkList`|
|(lecturer)/assignments/tracking/[id].tsx|F069–082|MockData|local / read|11.3–4|`WorkDetail`|
|(lecturer)/class/[id].tsx|F051–062|useMockDbStore|local / read|10.3/11.1|`ClassSpace`|
|(lecturer)/class/add-students/[id].tsx|F051–062|useMockDbStore|local / read|10.3/11.1|`Students`|
|(lecturer)/class/attendance/[id].tsx|F059–060|useMockDbStore, mockData|local / read|11.5|`LearningView`|
|(lecturer)/class/attendance-history/[id].tsx|F059–060|useMockDbStore, mockData|local / read|11.5|`LearningView`|
|(lecturer)/class/create-success.tsx|F051–062|local / child UI|local / read|10.3/11.1|`ClassSpace`|
|(lecturer)/class/create.tsx|F051–062|useMockDbStore, useAuthStore|createClass|10.3/11.1|`ClassForm`|
|(lecturer)/class/leave-approvals.tsx|F061|useMockDbStore, useAuthStore, mockData|leaveRequests, updateLeaveStatus|11.5|`LearningView`|
|(lecturer)/class/post-announcement/[id].tsx|F062|useMockDbStore, useAuthStore|createAnnouncement|11.1|`PostForm`|
|(lecturer)/class/settings/[id].tsx|F051–062|useMockDbStore|updateClass, archiveClass|10.3/11.1|`ClassForm`|
|(lecturer)/class/student-profile/[id].tsx|F093–106|useMockDbStore, mockData|local / read|10.2/11.7|`LearningView report`|
|(lecturer)/class/students/[id].tsx|F051–062|useMockDbStore, mockData|local / read|10.3/11.1|`Students`|
|(lecturer)/lessons/create.tsx|F063–068|local / child UI|local / read|11.2/12.2|`LessonEditor`|
|(lecturer)/lessons/library.tsx|F063–068|mockData|local / read|11.2/12.2|`Library`|
|(lecturer)/lessons/manage.tsx|F063–068|useMockDbStore|local / read|11.2/12.2|`Library`|
|(lecturer)/lessons/preview.tsx|F063–068|local / child UI|local / read|11.2/12.2|`Reading`|
|(lecturer)/lessons/publish.tsx|F063–068|useMockDbStore|createLesson|11.2/12.2|`LessonEditor`|
|(lecturer)/lessons/upload.tsx|F063–068|local / child UI|local / read|11.2/12.2|`LessonEditor`|
|(lecturer)/reports/[id].tsx|F083–086|local / child UI|local / read|11.7/12.4|`LearningView report`|
|(lecturer)/reports/at-risk/[id].tsx|F083–086|MockData|local / read|11.7/12.4|`LearningView report risk`|
|(lecturer)/reports/export/[id].tsx|F083–086|local / child UI|local / read|11.7/12.4|`LearningView report`|
|(lecturer)/reports/student/[id].tsx|F083–086|mockData|local / read|11.7/12.4|`LearningView report`|
|(shared)/_layout.tsx|F093–106|local / child UI|guard|11.6–7|`Stack / route guard`|
|(shared)/calendar/[id].tsx|F092|useMockDbStore, useAuthStore|local / read|11.6|`CalendarView`|
|(shared)/calendar/create.tsx|F092|useMockDbStore, useAuthStore|addCalendarEvent, updateCalendarEvent|11.6|`CalendarView`|
|(shared)/calendar/month.tsx|F092|useMockDbStore, useAuthStore|local / read|11.6|`CalendarView`|
|(shared)/calendar/week.tsx|F092|useAuthStore|local / read|11.6|`CalendarView week`|
|(shared)/change-password.tsx|F093–106|local / child UI|local / read|11.6–7|`SettingsView mode="password"`|
|(shared)/chat/[id].tsx|F087–089|useMockDbStore, useAuthStore|sendMessage, retryMessage, deleteMessage|11.6/12.3|`ChatPage`|
|(shared)/chat/group/[id].tsx|F087–089|useMockDbStore, useAuthStore|sendMessage, toggleGroupChatDisabled, pinGroupMessage, deleteMessage|11.6/12.3|`ChatPage`|
|(shared)/edit-profile.tsx|F093–106|useAuthStore|updateCurrentUser|10.2/11.7|`Profile and /schools`|
|(shared)/help.tsx|F093–106|local / child UI|local / read|11.6–7|`SettingsView mode="support"`|
|(shared)/notification-settings.tsx|F093–106|local / child UI|local / read|11.6–7|`SettingsView mode="notifications"`|
|(shared)/notifications.tsx|F093–106|useMockDbStore, useAuthStore|markAllNotificationsRead|11.6–7|`Notifications`|
|(shared)/qa/[id].tsx|F090–091|useMockDbStore, useAuthStore|addQaAnswer, toggleQaAnswerHelpful, markQaAnswerCorrect|11.6|`Discussion`|
|(shared)/qa/list.tsx|F090–091|useMockDbStore, useAuthStore, useDevScenarioStore|local / read|11.6|`Discussion`|
|(shared)/qa/new.tsx|F090–091|useMockDbStore, useAuthStore|addQaQuestion|11.6|`Discussion`|
|(shared)/security.tsx|F093–106|useAuthStore|logout|11.6–7|`SettingsView mode="settings"`|
|(shared)/settings.tsx|F093–106|useMockDbStore, useDevScenarioStore|setScenario|11.6–7|`SettingsView mode="settings"`|
|(shared)/support-form.tsx|F093–106|local / child UI|local / read|11.6–7|`SettingsView mode="support"`|
|(student)/(tabs)/_layout.tsx|F013–022|local / child UI|guard|10.3/11.1|`Stack / route guard`|
|(student)/(tabs)/assignments.tsx|F031–044|useMockDbStore, useDevScenarioStore|local / read|11.3–4|`WorkList tab`|
|(student)/(tabs)/classes.tsx|F013–022|useMockDbStore|local / read|10.3/11.1|`ClassList`|
|(student)/(tabs)/index.tsx|F013–022|useMockDbStore, useAuthStore, useDevScenarioStore|local / read|10.3/11.1|`ClassList home`|
|(student)/(tabs)/messages.tsx|F087|useMockDbStore, useAuthStore|markConversationRead|11.6|`Inbox`|
|(student)/(tabs)/profile.tsx|F093–106|local / child UI|local / read|10.2/11.7|`AccountOverview`|
|(student)/_layout.tsx|F013–022|local / child UI|guard|10.3/11.1|`Stack / route guard`|
|(student)/assignments/camera.tsx|F031–044|useAssignmentFlowStore|addCapturedPage|11.3–4|`WorkList`|
|(student)/assignments/compose/[id].tsx|F031–044|useMockDbStore, useAssignmentFlowStore|saveEssayDraft, submitAssignment|11.3–4|`WorkDetail`|
|(student)/assignments/essay/[id].tsx|F031–044|useMockDbStore, useAssignmentFlowStore|local / read|11.3–4|`WorkDetail`|
|(student)/assignments/quiz/[id].tsx|F031–044|local / child UI|local / read|11.3–4|`WorkDetail`|
|(student)/assignments/quiz/result/[id].tsx|F031–044|useAssignmentFlowStore|local / read|11.3–4|`AttemptPage`|
|(student)/assignments/quiz/review/[id].tsx|F031–044|useAssignmentFlowStore|local / read|11.3–4|`AttemptPage`|
|(student)/assignments/quiz/take/[id].tsx|F031–044|useMockDbStore, useAssignmentFlowStore|setLastQuizResult, submitAssignment|11.3–4|`AttemptPage`|
|(student)/assignments/success.tsx|F031–044|local / child UI|local / read|11.3–4|`WorkList`|
|(student)/class/[id].tsx|F013–022|useMockDbStore, MOCK_|leaveClass|10.3/11.1|`ClassSpace`|
|(student)/class/announcement/[id].tsx|F017|useMockDbStore, useAuthStore|addComment|11.1|`AnnouncementView`|
|(student)/class/join-qr.tsx|F013–022|local / child UI|local / read|10.3/11.1|`Scanner`|
|(student)/class/join.tsx|F013–022|useMockDbStore|joinClassByCode|10.3/11.1|`Join`|
|(student)/class/materials/[id].tsx|F013–022|useDevScenarioStore, MOCK_|local / read|10.3/11.1|`Library`|
|(student)/class/session/[id].tsx|F013–022|local / child UI|local / read|10.3/11.1|`LearningView`|
|(student)/grades/[id].tsx|F045–050|MOCK_|local / read|11.5|`LearningView report`|
|(student)/grades/attendance.tsx|F045–050|MOCK_|local / read|11.5|`LearningView`|
|(student)/grades/badges.tsx|F045–050|local / child UI|local / read|11.5|`LearningView report`|
|(student)/grades/index.tsx|F045–050|useDevScenarioStore, MOCK_|local / read|11.5|`LearningView report`|
|(student)/grades/leave-request.tsx|F045–050|useMockDbStore, useAuthStore|leaveRequests, submitLeaveRequest, updateLeaveStatus|11.5|`LearningView`|
|(student)/grades/progress.tsx|F045–050|MOCK_|local / read|11.5|`LearningView report`|
|(student)/lessons/index.tsx|F023–030|local / child UI|local / read|11.2/12.2|`Library`|
|(student)/lessons/notes/[id].tsx|F023–030|useMockDbStore|addOrUpdateNote, deleteNote|11.2/12.2|`Reading`|
|(student)/lessons/offline.tsx|F023–030|useMockDbStore|toggleLessonDownload|11.2/12.2|`Offline`|
|(student)/lessons/pdf/[id].tsx|F023–030|local / child UI|local / read|11.2/12.2|`Reading`|
|(student)/lessons/reading/[id].tsx|F023–030|useMockDbStore|completeLesson|11.2/12.2|`Reading`|
|(student)/lessons/video/[id].tsx|F023–030|useMockDbStore|completeLesson|11.2/12.2|`Reading`|
|(student)/lessons/video-landscape/[id].tsx|F023–030|local / child UI|local / read|11.2/12.2|`Reading`|
|_layout.tsx|F001|local / child UI|guard|9.2|`Stack / route guard`|
|explore.tsx|F001|local / child UI|local / read|9.2|`Redirect href="/"`|
|index.tsx|F001|local / child UI|local / read|9.2|`Root redirect`|
