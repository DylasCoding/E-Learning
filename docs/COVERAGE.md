# Route inventory at 3d61beb

Frame ranges follow IMPLEMENTATION_PLAN. Each row needs a server source or route guard. Static and local flows require validation against persisted data. Mutation column lists direct store actions where found.

|Route under src/app|Frames|Source|Action / gap|Target|
|---|---|---|---|---|
|(auth)/_layout.tsx|F001–012/FA|local / child UI|guard|10.2|
|(auth)/forgot-password.tsx|F001–012/FA|authService|local / read|10.2|
|(auth)/guide.tsx|F001–012/FA|useAuthStore|completeOnboarding|10.2|
|(auth)/intro.tsx|F001–012/FA|useAuthStore|markIntroSeen|10.2|
|(auth)/login.tsx|F001–012/FA|authService, useAuthStore|setSession, updateOnboardingDraft|10.2|
|(auth)/permissions.tsx|F001–012/FA|useAuthStore|updateOnboardingDraft|10.2|
|(auth)/profile-setup.tsx|F001–012/FA|useAuthStore|updateOnboardingDraft|10.2|
|(auth)/register.tsx|F001–012/FA|authService, useAuthStore|setSession, updateOnboardingDraft|10.2|
|(auth)/role.tsx|F001–012/FA|useAuthStore|updateOnboardingDraft|10.2|
|(auth)/school.tsx|F001–012/FA|useAuthStore|updateOnboardingDraft|10.2|
|(auth)/splash.tsx|F001–012/FA|useAuthStore|local / read|10.2|
|(auth)/verify-email.tsx|F001–012/FA|local / child UI|local / read|10.2|
|(lecturer)/(tabs)/_layout.tsx|F051–062|local / child UI|guard|10.3/11.1|
|(lecturer)/(tabs)/classes.tsx|F051–062|useMockDbStore, useAuthStore, useDevScenarioStore|local / read|10.3/11.1|
|(lecturer)/(tabs)/grading.tsx|F077|useDevScenarioStore, MockData|local / read|11.3|
|(lecturer)/(tabs)/index.tsx|F051–062|useMockDbStore, useAuthStore, useDevScenarioStore|leaveRequests|10.3/11.1|
|(lecturer)/(tabs)/messages.tsx|F087|useMockDbStore, useAuthStore, useDevScenarioStore|markConversationRead|11.6|
|(lecturer)/(tabs)/profile.tsx|F093–106|local / child UI|local / read|10.2/11.7|
|(lecturer)/_layout.tsx|F051–062|local / child UI|guard|10.3/11.1|
|(lecturer)/assignments/assign.tsx|F069–082|useMockDbStore, mockData|createAssignment|11.3–4|
|(lecturer)/assignments/create-essay.tsx|F069–082|local / child UI|local / read|11.3–4|
|(lecturer)/assignments/grade/[id].tsx|F069–082|useMockDbStore, MockData|gradeAssignment|11.3–4|
|(lecturer)/assignments/gradebook/[id].tsx|F069–082|MockData|local / read|11.3–4|
|(lecturer)/assignments/list.tsx|F069–082|useMockDbStore, useDevScenarioStore, MockData|local / read|11.3–4|
|(lecturer)/assignments/question-analysis/[id].tsx|F069–082|MockData|local / read|11.3–4|
|(lecturer)/assignments/question-bank.tsx|F069–082|MockData|local / read|11.3–4|
|(lecturer)/assignments/quiz-questions.tsx|F069–082|MockData|local / read|11.3–4|
|(lecturer)/assignments/quiz-result/[id].tsx|F069–082|MockData|local / read|11.3–4|
|(lecturer)/assignments/quiz-setup.tsx|F069–082|local / child UI|local / read|11.3–4|
|(lecturer)/assignments/return.tsx|F069–082|useMockDbStore, MockData|gradeAssignment|11.3–4|
|(lecturer)/assignments/tracking/[id].tsx|F069–082|MockData|local / read|11.3–4|
|(lecturer)/class/[id].tsx|F051–062|useMockDbStore|local / read|10.3/11.1|
|(lecturer)/class/add-students/[id].tsx|F051–062|useMockDbStore|local / read|10.3/11.1|
|(lecturer)/class/attendance/[id].tsx|F059–060|useMockDbStore, mockData|local / read|11.5|
|(lecturer)/class/attendance-history/[id].tsx|F059–060|useMockDbStore, mockData|local / read|11.5|
|(lecturer)/class/create-success.tsx|F051–062|local / child UI|local / read|10.3/11.1|
|(lecturer)/class/create.tsx|F051–062|useMockDbStore, useAuthStore|createClass|10.3/11.1|
|(lecturer)/class/leave-approvals.tsx|F061|useMockDbStore, useAuthStore, mockData|leaveRequests, updateLeaveStatus|11.5|
|(lecturer)/class/post-announcement/[id].tsx|F062|useMockDbStore, useAuthStore|createAnnouncement|11.1|
|(lecturer)/class/settings/[id].tsx|F051–062|useMockDbStore|updateClass, archiveClass|10.3/11.1|
|(lecturer)/class/student-profile/[id].tsx|F093–106|useMockDbStore, mockData|local / read|10.2/11.7|
|(lecturer)/class/students/[id].tsx|F051–062|useMockDbStore, mockData|local / read|10.3/11.1|
|(lecturer)/lessons/create.tsx|F063–068|local / child UI|local / read|11.2/12.2|
|(lecturer)/lessons/library.tsx|F063–068|mockData|local / read|11.2/12.2|
|(lecturer)/lessons/manage.tsx|F063–068|useMockDbStore|local / read|11.2/12.2|
|(lecturer)/lessons/preview.tsx|F063–068|local / child UI|local / read|11.2/12.2|
|(lecturer)/lessons/publish.tsx|F063–068|useMockDbStore|createLesson|11.2/12.2|
|(lecturer)/lessons/upload.tsx|F063–068|local / child UI|local / read|11.2/12.2|
|(lecturer)/reports/[id].tsx|F083–086|local / child UI|local / read|11.7/12.4|
|(lecturer)/reports/at-risk/[id].tsx|F083–086|MockData|local / read|11.7/12.4|
|(lecturer)/reports/export/[id].tsx|F083–086|local / child UI|local / read|11.7/12.4|
|(lecturer)/reports/student/[id].tsx|F083–086|mockData|local / read|11.7/12.4|
|(shared)/_layout.tsx|F093–106|local / child UI|guard|11.6–7|
|(shared)/calendar/[id].tsx|F092|useMockDbStore, useAuthStore|local / read|11.6|
|(shared)/calendar/create.tsx|F092|useMockDbStore, useAuthStore|addCalendarEvent, updateCalendarEvent|11.6|
|(shared)/calendar/month.tsx|F092|useMockDbStore, useAuthStore|local / read|11.6|
|(shared)/calendar/week.tsx|F092|useAuthStore|local / read|11.6|
|(shared)/change-password.tsx|F093–106|local / child UI|local / read|11.6–7|
|(shared)/chat/[id].tsx|F087–089|useMockDbStore, useAuthStore|sendMessage, retryMessage, deleteMessage|11.6/12.3|
|(shared)/chat/group/[id].tsx|F087–089|useMockDbStore, useAuthStore|sendMessage, toggleGroupChatDisabled, pinGroupMessage, deleteMessage|11.6/12.3|
|(shared)/edit-profile.tsx|F093–106|useAuthStore|updateCurrentUser|10.2/11.7|
|(shared)/help.tsx|F093–106|local / child UI|local / read|11.6–7|
|(shared)/notification-settings.tsx|F093–106|local / child UI|local / read|11.6–7|
|(shared)/notifications.tsx|F093–106|useMockDbStore, useAuthStore|markAllNotificationsRead|11.6–7|
|(shared)/qa/[id].tsx|F090–091|useMockDbStore, useAuthStore|addQaAnswer, toggleQaAnswerHelpful, markQaAnswerCorrect|11.6|
|(shared)/qa/list.tsx|F090–091|useMockDbStore, useAuthStore, useDevScenarioStore|local / read|11.6|
|(shared)/qa/new.tsx|F090–091|useMockDbStore, useAuthStore|addQaQuestion|11.6|
|(shared)/security.tsx|F093–106|useAuthStore|logout|11.6–7|
|(shared)/settings.tsx|F093–106|useMockDbStore, useDevScenarioStore|setScenario|11.6–7|
|(shared)/support-form.tsx|F093–106|local / child UI|local / read|11.6–7|
|(student)/(tabs)/_layout.tsx|F013–022|local / child UI|guard|10.3/11.1|
|(student)/(tabs)/assignments.tsx|F031–044|useMockDbStore, useDevScenarioStore|local / read|11.3–4|
|(student)/(tabs)/classes.tsx|F013–022|useMockDbStore|local / read|10.3/11.1|
|(student)/(tabs)/index.tsx|F013–022|useMockDbStore, useAuthStore, useDevScenarioStore|local / read|10.3/11.1|
|(student)/(tabs)/messages.tsx|F087|useMockDbStore, useAuthStore|markConversationRead|11.6|
|(student)/(tabs)/profile.tsx|F093–106|local / child UI|local / read|10.2/11.7|
|(student)/_layout.tsx|F013–022|local / child UI|guard|10.3/11.1|
|(student)/assignments/camera.tsx|F031–044|useAssignmentFlowStore|addCapturedPage|11.3–4|
|(student)/assignments/compose/[id].tsx|F031–044|useMockDbStore, useAssignmentFlowStore|saveEssayDraft, submitAssignment|11.3–4|
|(student)/assignments/essay/[id].tsx|F031–044|useMockDbStore, useAssignmentFlowStore|local / read|11.3–4|
|(student)/assignments/quiz/[id].tsx|F031–044|local / child UI|local / read|11.3–4|
|(student)/assignments/quiz/result/[id].tsx|F031–044|useAssignmentFlowStore|local / read|11.3–4|
|(student)/assignments/quiz/review/[id].tsx|F031–044|useAssignmentFlowStore|local / read|11.3–4|
|(student)/assignments/quiz/take/[id].tsx|F031–044|useMockDbStore, useAssignmentFlowStore|setLastQuizResult, submitAssignment|11.3–4|
|(student)/assignments/success.tsx|F031–044|local / child UI|local / read|11.3–4|
|(student)/class/[id].tsx|F013–022|useMockDbStore, MOCK_|leaveClass|10.3/11.1|
|(student)/class/announcement/[id].tsx|F017|useMockDbStore, useAuthStore|addComment|11.1|
|(student)/class/join-qr.tsx|F013–022|local / child UI|local / read|10.3/11.1|
|(student)/class/join.tsx|F013–022|useMockDbStore|joinClassByCode|10.3/11.1|
|(student)/class/materials/[id].tsx|F013–022|useDevScenarioStore, MOCK_|local / read|10.3/11.1|
|(student)/class/session/[id].tsx|F013–022|local / child UI|local / read|10.3/11.1|
|(student)/grades/[id].tsx|F045–050|MOCK_|local / read|11.5|
|(student)/grades/attendance.tsx|F045–050|MOCK_|local / read|11.5|
|(student)/grades/badges.tsx|F045–050|local / child UI|local / read|11.5|
|(student)/grades/index.tsx|F045–050|useDevScenarioStore, MOCK_|local / read|11.5|
|(student)/grades/leave-request.tsx|F045–050|useMockDbStore, useAuthStore|leaveRequests, submitLeaveRequest, updateLeaveStatus|11.5|
|(student)/grades/progress.tsx|F045–050|MOCK_|local / read|11.5|
|(student)/lessons/index.tsx|F023–030|local / child UI|local / read|11.2/12.2|
|(student)/lessons/notes/[id].tsx|F023–030|useMockDbStore|addOrUpdateNote, deleteNote|11.2/12.2|
|(student)/lessons/offline.tsx|F023–030|useMockDbStore|toggleLessonDownload|11.2/12.2|
|(student)/lessons/pdf/[id].tsx|F023–030|local / child UI|local / read|11.2/12.2|
|(student)/lessons/reading/[id].tsx|F023–030|useMockDbStore|completeLesson|11.2/12.2|
|(student)/lessons/video/[id].tsx|F023–030|useMockDbStore|completeLesson|11.2/12.2|
|(student)/lessons/video-landscape/[id].tsx|F023–030|local / child UI|local / read|11.2/12.2|
|_layout.tsx|F001|local / child UI|guard|9.2|
|explore.tsx|F001|local / child UI|local / read|9.2|
|index.tsx|F001|local / child UI|local / read|9.2|
