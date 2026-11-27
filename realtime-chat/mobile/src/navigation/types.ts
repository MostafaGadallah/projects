export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

export type AppStackParamList = {
  Conversations: undefined;
  Chat: {
    conversationId: string;
    recipientName: string;
  };
  Profile: undefined;
};
