export type RootStackParamList = {
  '(tabs)': undefined;
  '(auth)': undefined;
  'course-details': { courseId?: string };
  exams: undefined;
  notes: undefined;
  notifications: undefined;
};

export type AuthStackParamList = {
  login: undefined;
  register: undefined;
};

export type MainTabParamList = {
  index: undefined;
  courses: undefined;
  schedule: undefined;
  assignments: undefined;
  profile: undefined;
};
