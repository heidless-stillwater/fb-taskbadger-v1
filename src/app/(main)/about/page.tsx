
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function AboutPage() {
  return (
    <div className="container mx-auto max-w-4xl px-4 py-8 md:py-12">
      <Card>
        <CardHeader>
          <CardTitle className="font-headline text-4xl">About TaskBadger</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-muted-foreground">
          <p>
            Welcome to TaskBadger, your all-in-one solution for task management.
            This application is designed to be a powerful, intuitive tool for both everyday users and professionals.
          </p>
          <p>
            Our mission is to simplify complexity. Whether you're managing your personal to-do list or collaborating with a team, TaskBadger provides the features you need in a clean, accessible, and mobile-first interface.
          </p>
          <p>
            This app is a demonstration of modern web technologies, including Next.js, Genkit for AI-powered features, and a beautiful UI built with shadcn/ui and Tailwind CSS.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
