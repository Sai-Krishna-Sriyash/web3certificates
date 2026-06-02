import NextAuth, { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  callbacks: {
    async signIn({ user }) {
      // Strictly restrict login to the TUM Blockchain domain
      if (user.email && user.email.endsWith("@tum-blockchain.com")) {
        return true;
      }
      
      // If they use any other domain (e.g., @gmail.com), block them
      return false;
    },
  },
};

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };