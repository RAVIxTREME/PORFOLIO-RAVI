import type { Metadata } from 'next'
import Link from 'next/link'
import { ResumeDoc } from '@/components/ResumeDoc'
import { ResumeFit } from '@/components/ResumeFit'
import { resume } from '@/lib/resume'

export const metadata: Metadata = {
  title: `Résumé — ${resume.name}`,
  description: `${resume.name}'s résumé: education, skills, experience, projects and achievements.`,
}

export default function ResumePage() {
  return (
    <main className="resume-page">
      <div className="resume-bar">
        <Link href="/" className="resume-back">
          ← Back to the site
        </Link>
        {resume.pdf && (
          <a className="btn-dark" href={resume.pdf} download>
            Download PDF
          </a>
        )}
      </div>
      <ResumeFit>
        <ResumeDoc />
      </ResumeFit>
    </main>
  )
}
