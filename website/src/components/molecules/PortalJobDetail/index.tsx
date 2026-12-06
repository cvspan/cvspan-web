'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import Button from '@/components/molecules/Button';
import PortalHtml from '@/components/molecules/PortalContent/PortalHtml';
import { ANIMATE_PROPS } from '@/helpers/motion';
import type { PortalJobDetail } from '@/lib/portal';
import ApplyForm from './ApplyForm';

/** Where the "Apply here" button goes: the form below, an email, or an external page. */
function applyHref(job: PortalJobDetail) {
    if (job.apply.method === 'email' && job.apply.target) return `mailto:${job.apply.target}`;
    if (job.apply.method === 'url' && job.apply.target) return job.apply.target;
    return '#apply';
}

/** "21 October 2026". Fixed to UTC so the server and the browser always print the same day. */
function formatDate(isoDate: string) {
    return new Date(isoDate).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
    });
}

/** Whole days until the closing date, counting the closing day itself. Negative once it has passed. */
function daysUntil(isoDate: string) {
    const lastMoment = new Date(`${isoDate.slice(0, 10)}T23:59:59Z`).getTime();
    return Math.ceil((lastMoment - Date.now()) / 86_400_000);
}

function openingsLabel(count: number) {
    return count === 1 ? '1 opening' : `${count} openings`;
}

/** One label and value in the "Role at a glance" panel. */
const Fact = ({ label, value, note }: { label: string; value: string; note?: React.ReactNode }) => (
    <div className="min-w-0">
        <dt className="mb-1 font-eudoxus text-[12px] font-medium uppercase tracking-[0.08em] text-[#767676]">
            {label}
        </dt>
        <dd className="font-eudoxus text-[16px] font-medium leading-[24px] text-[#1a1a1a]">
            {value}
            {note}
        </dd>
    </div>
);

/** "12 days left", or a calm "Closing today". Nothing once the date has gone. */
const DaysLeft = ({ closingDate }: { closingDate: string }) => {
    const days = daysUntil(closingDate);
    if (days < 0) return null;
    const urgent = days <= 7;
    return (
        <span
            suppressHydrationWarning
            className={`ml-2 inline-block rounded-[20px] px-2 py-[2px] align-middle font-eudoxus text-[12px] font-medium ${
                urgent ? 'bg-[#FEF0C7] text-[#93370D]' : 'bg-[#1a1aff]/10 text-[#1a1aff]'
            }`}
        >
            {days === 0 ? 'Closes today' : days === 1 ? '1 day left' : `${days} days left`}
        </span>
    );
};

/** Everything a person weighs before applying, in one place instead of a row of small pills. */
const RoleAtAGlance = ({ job }: { job: PortalJobDetail }) => {
    const closed = job.closingDate ? daysUntil(job.closingDate) < 0 : false;
    const where = job.location ?? job.workModeLabel;
    const mode = job.location && job.workModeLabel ? job.workModeLabel : null;

    return (
        <section
            aria-label="Role at a glance"
            className="mb-10 rounded-[16px] border-[1px] border-[#E6E6E6] bg-[#FAFAFA] p-5 lg:p-6"
        >
            {job.salary && (
                <div className="mb-5 rounded-[12px] bg-[#1a1aff]/[0.06] px-4 py-3">
                    <p className="mb-1 font-eudoxus text-[12px] font-medium uppercase tracking-[0.08em] text-[#1a1aff]">
                        Pay
                    </p>
                    <p className="font-eudoxus text-[20px] font-semibold leading-[28px] text-[#1a1aff] lg:text-[24px] lg:leading-[32px]">
                        {job.salary.display}
                    </p>
                </div>
            )}

            <dl className="grid grid-cols-2 gap-x-6 gap-y-5 lg:grid-cols-3">
                <Fact label="Employment" value={job.employmentLabel} />
                <Fact label="Level" value={job.seniorityLabel} />
                <Fact label="Openings" value={openingsLabel(job.openings)} />
                <Fact
                    label="Where"
                    value={where}
                    note={mode ? <span className="block text-[14px] font-normal text-[#767676]">{mode}</span> : null}
                />
                {job.experience && <Fact label="Experience" value={job.experience} />}
                {job.language && <Fact label="Language" value={job.language} />}
                {job.closingDate && (
                    <Fact
                        label="Applications close"
                        value={closed ? `${formatDate(job.closingDate)} (closed)` : formatDate(job.closingDate)}
                        note={closed ? null : <DaysLeft closingDate={job.closingDate} />}
                    />
                )}
            </dl>
        </section>
    );
};

const ApplyButton = ({ job }: { job: PortalJobDetail }) => (
    <Link href={applyHref(job)}>
        <Button
            fullWidth
            height="56px"
            title="APPLY HERE"
            rightIcon={'/assets/images/arrowUp.svg'}
            animateRightIconOnHover
            rightIconSize="24px"
        />
    </Link>
);

/** A role published from the CVSpan Portal. Mirrors the layout of the original hand-written role pages. */
const PortalJobDetailView = ({ job }: { job: PortalJobDetail }) => {
    return (
        <section className="py-[80px] lg:py-[120px]">
            <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-[32px] px-[16px] lg:flex-row">
                <motion.div
                    {...ANIMATE_PROPS({ delay: 0, from: 'left' })}
                    className="hidden h-auto w-full max-w-full flex-col lg:sticky lg:top-[100px] lg:flex lg:h-[264px] lg:max-w-[200px]"
                >
                    <ApplyButton job={job} />
                    <p className="mt-3 text-center font-eudoxus text-[13px] leading-[20px] text-[#767676]">
                        {openingsLabel(job.openings)}
                        {job.closingDate && daysUntil(job.closingDate) >= 0 && (
                            <>
                                <br />
                                Closes {formatDate(job.closingDate)}
                            </>
                        )}
                    </p>
                </motion.div>

                <div className="ml-auto w-full pt-[60px] lg:max-w-[800px] lg:pt-0">
                    <div className="mb-[32px]">
                        <h1 className="mb-3 font-pp-mori text-[34px] font-semibold leading-[42px] text-[#1a1a1a] lg:text-[60px] lg:leading-[64px]">
                            {job.title}
                        </h1>
                        {job.department && (
                            <span className="font-eudoxus text-[24px] font-medium leading-[32px] text-[#1a1aff]">
                                {job.department.name}
                            </span>
                        )}
                    </div>

                    {job.summary && (
                        <p className="mb-8 font-eudoxus text-[18px] leading-[28px] text-[#1a1a1a]">{job.summary}</p>
                    )}

                    <RoleAtAGlance job={job} />

                    <PortalHtml html={job.descriptionHtml} />

                    {job.skills.length > 0 && (
                        <div className="mt-10">
                            <p className="mb-4 font-eudoxus text-[24px] font-medium leading-[32px] text-[#1a1a1a]">
                                Skills
                            </p>
                            <ul className="flex flex-wrap gap-[8px]">
                                {job.skills.map((skill) => (
                                    <li
                                        key={skill}
                                        className="rounded-[20px] border-[1px] border-[#D1D1D1] px-3 py-1 font-eudoxus text-[14px] text-[#484848]"
                                    >
                                        {skill}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {job.apply.method === 'portal' && (
                        <div className="mt-12 border-t-[1px] border-[#D1D1D1] pt-10">
                            <ApplyForm slug={job.slug} title={job.title} />
                        </div>
                    )}
                </div>
            </div>

            <div className="sticky bottom-0 left-0 right-0 z-50 mt-[60px] w-full border-t-[1px] border-[#D1D1D1] bg-white p-4 lg:hidden">
                <ApplyButton job={job} />
            </div>
        </section>
    );
};

export default PortalJobDetailView;
