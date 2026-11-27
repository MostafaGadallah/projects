class PresenceTracker {
  // Map of userId to Set of socketIds
  private userSocketsMap: Map<string, Set<string>> = new Map();

  /**
   * Registers a socket connection for a user.
   * @returns true if the user was previously offline (first socket connection).
   */
  public addSocket(userId: string, socketId: string): boolean {
    let sockets = this.userSocketsMap.get(userId);
    const wasOffline = !sockets || sockets.size === 0;

    if (!sockets) {
      sockets = new Set<string>();
      this.userSocketsMap.set(userId, sockets);
    }

    sockets.add(socketId);
    return wasOffline;
  }

  /**
   * Removes a socket connection for a user.
   * @returns true if the user has no active sockets left (user went offline).
   */
  public removeSocket(userId: string, socketId: string): boolean {
    const sockets = this.userSocketsMap.get(userId);
    if (!sockets) return false;

    sockets.delete(socketId);

    if (sockets.size === 0) {
      this.userSocketsMap.delete(userId);
      return true;
    }

    return false;
  }

  public isUserOnline(userId: string): boolean {
    const sockets = this.userSocketsMap.get(userId);
    return !!sockets && sockets.size > 0;
  }

  public getOnlineUserIds(): string[] {
    return Array.from(this.userSocketsMap.keys());
  }

  public getUserSocketIds(userId: string): string[] {
    const sockets = this.userSocketsMap.get(userId);
    return sockets ? Array.from(sockets) : [];
  }
}

export const presenceTracker = new PresenceTracker();
