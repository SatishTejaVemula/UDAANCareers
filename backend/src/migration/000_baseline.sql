--
-- PostgreSQL database dump
--

\restrict kkbIObr5gBd2KsgEepN2FNEPBM4HJEk3hLE58aOhR8YIm00knh4IBvVTQQxaw5B

-- Dumped from database version 18.7
-- Dumped by pg_dump version 18.6

-- Started on 2026-12-06 17:52:31

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- TOC entry 4 (class 2615 OID 2200)
-- Name: public; Type: SCHEMA; Schema: -; Owner: pg_database_owner
--

CREATE SCHEMA public;


ALTER SCHEMA public OWNER TO pg_database_owner;

--
-- TOC entry 5166 (class 0 OID 0)
-- Dependencies: 4
-- Name: SCHEMA public; Type: COMMENT; Schema: -; Owner: pg_database_owner
--

COMMENT ON SCHEMA public IS 'standard public schema';


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- TOC entry 237 (class 1259 OID 32839)
-- Name: admin_audit_logs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.admin_audit_logs (
    id bigint NOT NULL,
    admin_user_id bigint,
    action character varying(100) NOT NULL,
    target_type character varying(50) NOT NULL,
    target_id bigint,
    details jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.admin_audit_logs ALTER COLUMN id SET (pg_attver=32225360);
ALTER TABLE ONLY public.admin_audit_logs ALTER COLUMN admin_user_id SET (pg_attver=32225360);
ALTER TABLE ONLY public.admin_audit_logs ALTER COLUMN action SET (pg_attver=32225360);
ALTER TABLE ONLY public.admin_audit_logs ALTER COLUMN target_type SET (pg_attver=32225360);
ALTER TABLE ONLY public.admin_audit_logs ALTER COLUMN target_id SET (pg_attver=32225360);
ALTER TABLE ONLY public.admin_audit_logs ALTER COLUMN details SET (pg_attver=32225360);
ALTER TABLE ONLY public.admin_audit_logs ALTER COLUMN created_at SET (pg_attver=32225360);


ALTER TABLE public.admin_audit_logs OWNER TO postgres;

--
-- TOC entry 236 (class 1259 OID 32838)
-- Name: admin_audit_logs_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.admin_audit_logs_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.admin_audit_logs_id_seq OWNER TO postgres;

--
-- TOC entry 5167 (class 0 OID 0)
-- Dependencies: 236
-- Name: admin_audit_logs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.admin_audit_logs_id_seq OWNED BY public.admin_audit_logs.id;


--
-- TOC entry 227 (class 1259 OID 24670)
-- Name: companies; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.companies (
    id bigint NOT NULL,
    owner_user_id bigint NOT NULL,
    name character varying(200) NOT NULL,
    description text,
    website text,
    industry character varying(150),
    city character varying(150),
    state character varying(100),
    verification_status character varying(30) DEFAULT 'pending'::character varying NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    verification_reason text,
    verified_at timestamp with time zone,
    verified_by bigint,
    CONSTRAINT companies_verification_status_check CHECK (((verification_status)::text = ANY ((ARRAY['pending'::character varying, 'verified'::character varying, 'rejected'::character varying])::text[])))
);
ALTER TABLE ONLY public.companies ALTER COLUMN id SET (pg_attver=30691304);
ALTER TABLE ONLY public.companies ALTER COLUMN owner_user_id SET (pg_attver=30691304);
ALTER TABLE ONLY public.companies ALTER COLUMN name SET (pg_attver=30691304);
ALTER TABLE ONLY public.companies ALTER COLUMN description SET (pg_attver=30691304);
ALTER TABLE ONLY public.companies ALTER COLUMN website SET (pg_attver=30691304);
ALTER TABLE ONLY public.companies ALTER COLUMN industry SET (pg_attver=30691304);
ALTER TABLE ONLY public.companies ALTER COLUMN city SET (pg_attver=30691304);
ALTER TABLE ONLY public.companies ALTER COLUMN state SET (pg_attver=30691304);
ALTER TABLE ONLY public.companies ALTER COLUMN verification_status SET (pg_attver=30691304);
ALTER TABLE ONLY public.companies ALTER COLUMN created_at SET (pg_attver=30691304);
ALTER TABLE ONLY public.companies ALTER COLUMN updated_at SET (pg_attver=30691304);
ALTER TABLE ONLY public.companies ALTER COLUMN verification_reason SET (pg_attver=32023112);
ALTER TABLE ONLY public.companies ALTER COLUMN verified_at SET (pg_attver=32049544);
ALTER TABLE ONLY public.companies ALTER COLUMN verified_by SET (pg_attver=32049976);


ALTER TABLE public.companies OWNER TO postgres;

--
-- TOC entry 226 (class 1259 OID 24669)
-- Name: companies_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.companies_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.companies_id_seq OWNER TO postgres;

--
-- TOC entry 5168 (class 0 OID 0)
-- Dependencies: 226
-- Name: companies_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.companies_id_seq OWNED BY public.companies.id;


--
-- TOC entry 223 (class 1259 OID 24630)
-- Name: email_otp_rate_limits; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.email_otp_rate_limits (
    email character varying(320) NOT NULL,
    purpose character varying(50) NOT NULL,
    last_sent_at timestamp with time zone DEFAULT now(),
    window_started_at timestamp with time zone DEFAULT now() NOT NULL,
    sends_in_window integer DEFAULT 0 NOT NULL,
    CONSTRAINT email_otp_rate_limits_sends_in_window_check CHECK ((sends_in_window >= 0))
);
ALTER TABLE ONLY public.email_otp_rate_limits ALTER COLUMN email SET (pg_attver=30623840);
ALTER TABLE ONLY public.email_otp_rate_limits ALTER COLUMN purpose SET (pg_attver=30623840);
ALTER TABLE ONLY public.email_otp_rate_limits ALTER COLUMN last_sent_at SET (pg_attver=30623840);
ALTER TABLE ONLY public.email_otp_rate_limits ALTER COLUMN window_started_at SET (pg_attver=30623840);
ALTER TABLE ONLY public.email_otp_rate_limits ALTER COLUMN sends_in_window SET (pg_attver=30623840);


ALTER TABLE public.email_otp_rate_limits OWNER TO postgres;

--
-- TOC entry 222 (class 1259 OID 24607)
-- Name: email_otp_verifications; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.email_otp_verifications (
    id bigint NOT NULL,
    email character varying(320) NOT NULL,
    purpose character varying(50) NOT NULL,
    otp_hash text NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    attempts integer DEFAULT 0 NOT NULL,
    last_sent_at timestamp with time zone DEFAULT now() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT email_otp_verifications_attempts_check CHECK ((attempts >= 0))
);
ALTER TABLE ONLY public.email_otp_verifications ALTER COLUMN id SET (pg_attver=30532608);
ALTER TABLE ONLY public.email_otp_verifications ALTER COLUMN email SET (pg_attver=30532608);
ALTER TABLE ONLY public.email_otp_verifications ALTER COLUMN purpose SET (pg_attver=30532608);
ALTER TABLE ONLY public.email_otp_verifications ALTER COLUMN otp_hash SET (pg_attver=30532608);
ALTER TABLE ONLY public.email_otp_verifications ALTER COLUMN expires_at SET (pg_attver=30532608);
ALTER TABLE ONLY public.email_otp_verifications ALTER COLUMN attempts SET (pg_attver=30532608);
ALTER TABLE ONLY public.email_otp_verifications ALTER COLUMN last_sent_at SET (pg_attver=30532608);
ALTER TABLE ONLY public.email_otp_verifications ALTER COLUMN created_at SET (pg_attver=30532608);


ALTER TABLE public.email_otp_verifications OWNER TO postgres;

--
-- TOC entry 221 (class 1259 OID 24606)
-- Name: email_otp_verifications_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.email_otp_verifications_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.email_otp_verifications_id_seq OWNER TO postgres;

--
-- TOC entry 5169 (class 0 OID 0)
-- Dependencies: 221
-- Name: email_otp_verifications_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.email_otp_verifications_id_seq OWNED BY public.email_otp_verifications.id;


--
-- TOC entry 231 (class 1259 OID 24739)
-- Name: email_outbox; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.email_outbox (
    id bigint NOT NULL,
    recipient_email character varying(320) NOT NULL,
    purpose character varying(100) NOT NULL,
    encrypted_payload text NOT NULL,
    status character varying(30) DEFAULT 'pending'::character varying NOT NULL,
    attempts integer DEFAULT 0 NOT NULL,
    next_attempt_at timestamp with time zone DEFAULT now() NOT NULL,
    processing_started_at timestamp with time zone,
    sent_at timestamp with time zone,
    last_error_code character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT email_outbox_attempts_check CHECK ((attempts >= 0)),
    CONSTRAINT email_outbox_status_check CHECK (((status)::text = ANY ((ARRAY['pending'::character varying, 'processing'::character varying, 'sent'::character varying, 'failed'::character varying])::text[])))
);
ALTER TABLE ONLY public.email_outbox ALTER COLUMN id SET (pg_attver=30830888);
ALTER TABLE ONLY public.email_outbox ALTER COLUMN recipient_email SET (pg_attver=30830888);
ALTER TABLE ONLY public.email_outbox ALTER COLUMN purpose SET (pg_attver=30830888);
ALTER TABLE ONLY public.email_outbox ALTER COLUMN encrypted_payload SET (pg_attver=30830888);
ALTER TABLE ONLY public.email_outbox ALTER COLUMN status SET (pg_attver=30830888);
ALTER TABLE ONLY public.email_outbox ALTER COLUMN attempts SET (pg_attver=30830888);
ALTER TABLE ONLY public.email_outbox ALTER COLUMN next_attempt_at SET (pg_attver=30830888);
ALTER TABLE ONLY public.email_outbox ALTER COLUMN processing_started_at SET (pg_attver=30830888);
ALTER TABLE ONLY public.email_outbox ALTER COLUMN sent_at SET (pg_attver=30830888);
ALTER TABLE ONLY public.email_outbox ALTER COLUMN last_error_code SET (pg_attver=30830888);
ALTER TABLE ONLY public.email_outbox ALTER COLUMN created_at SET (pg_attver=30830888);
ALTER TABLE ONLY public.email_outbox ALTER COLUMN updated_at SET (pg_attver=30830888);


ALTER TABLE public.email_outbox OWNER TO postgres;

--
-- TOC entry 230 (class 1259 OID 24738)
-- Name: email_outbox_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.email_outbox_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.email_outbox_id_seq OWNER TO postgres;

--
-- TOC entry 5170 (class 0 OID 0)
-- Dependencies: 230
-- Name: email_outbox_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.email_outbox_id_seq OWNED BY public.email_outbox.id;


--
-- TOC entry 235 (class 1259 OID 32796)
-- Name: job_applications; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.job_applications (
    id bigint NOT NULL,
    user_id bigint NOT NULL,
    job_id bigint NOT NULL,
    application_url text NOT NULL,
    status character varying(30) DEFAULT 'APPLIED'::character varying NOT NULL,
    applied_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_job_application_status CHECK (((status)::text = ANY ((ARRAY['APPLIED'::character varying, 'INTERVIEW'::character varying, 'OFFER'::character varying, 'REJECTED'::character varying, 'WITHDRAWN'::character varying])::text[])))
);
ALTER TABLE ONLY public.job_applications ALTER COLUMN id SET (pg_attver=31632160);
ALTER TABLE ONLY public.job_applications ALTER COLUMN user_id SET (pg_attver=31632160);
ALTER TABLE ONLY public.job_applications ALTER COLUMN job_id SET (pg_attver=31632160);
ALTER TABLE ONLY public.job_applications ALTER COLUMN application_url SET (pg_attver=31632160);
ALTER TABLE ONLY public.job_applications ALTER COLUMN status SET (pg_attver=31632160);
ALTER TABLE ONLY public.job_applications ALTER COLUMN applied_at SET (pg_attver=31632160);
ALTER TABLE ONLY public.job_applications ALTER COLUMN updated_at SET (pg_attver=31632160);


ALTER TABLE public.job_applications OWNER TO postgres;

--
-- TOC entry 234 (class 1259 OID 32795)
-- Name: job_applications_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.job_applications ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.job_applications_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- TOC entry 225 (class 1259 OID 24645)
-- Name: job_seeker_profiles; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.job_seeker_profiles (
    id bigint NOT NULL,
    user_id bigint NOT NULL,
    phone character varying(30),
    city character varying(150),
    state character varying(100),
    headline character varying(250),
    summary text,
    skills text[] DEFAULT '{}'::text[] NOT NULL,
    experience_years numeric(5,2),
    education text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    experience jsonb DEFAULT '[]'::jsonb NOT NULL,
    projects jsonb DEFAULT '[]'::jsonb NOT NULL,
    certifications jsonb DEFAULT '[]'::jsonb NOT NULL,
    linkedin_url text,
    github_url text,
    portfolio_url text,
    CONSTRAINT job_seeker_profiles_experience_years_check CHECK (((experience_years IS NULL) OR (experience_years >= (0)::numeric)))
);
ALTER TABLE ONLY public.job_seeker_profiles ALTER COLUMN id SET (pg_attver=30643480);
ALTER TABLE ONLY public.job_seeker_profiles ALTER COLUMN user_id SET (pg_attver=30643480);
ALTER TABLE ONLY public.job_seeker_profiles ALTER COLUMN phone SET (pg_attver=30643480);
ALTER TABLE ONLY public.job_seeker_profiles ALTER COLUMN city SET (pg_attver=30643480);
ALTER TABLE ONLY public.job_seeker_profiles ALTER COLUMN state SET (pg_attver=30643480);
ALTER TABLE ONLY public.job_seeker_profiles ALTER COLUMN headline SET (pg_attver=30643480);
ALTER TABLE ONLY public.job_seeker_profiles ALTER COLUMN summary SET (pg_attver=30643480);
ALTER TABLE ONLY public.job_seeker_profiles ALTER COLUMN skills SET (pg_attver=30643480);
ALTER TABLE ONLY public.job_seeker_profiles ALTER COLUMN experience_years SET (pg_attver=30643480);
ALTER TABLE ONLY public.job_seeker_profiles ALTER COLUMN education SET (pg_attver=30643480);
ALTER TABLE ONLY public.job_seeker_profiles ALTER COLUMN created_at SET (pg_attver=30643480);
ALTER TABLE ONLY public.job_seeker_profiles ALTER COLUMN updated_at SET (pg_attver=30643480);
ALTER TABLE ONLY public.job_seeker_profiles ALTER COLUMN experience SET (pg_attver=31849112);
ALTER TABLE ONLY public.job_seeker_profiles ALTER COLUMN projects SET (pg_attver=31902728);
ALTER TABLE ONLY public.job_seeker_profiles ALTER COLUMN certifications SET (pg_attver=31903992);
ALTER TABLE ONLY public.job_seeker_profiles ALTER COLUMN linkedin_url SET (pg_attver=31905264);
ALTER TABLE ONLY public.job_seeker_profiles ALTER COLUMN github_url SET (pg_attver=31905704);
ALTER TABLE ONLY public.job_seeker_profiles ALTER COLUMN portfolio_url SET (pg_attver=31906136);


ALTER TABLE public.job_seeker_profiles OWNER TO postgres;

--
-- TOC entry 224 (class 1259 OID 24644)
-- Name: job_seeker_profiles_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.job_seeker_profiles_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.job_seeker_profiles_id_seq OWNER TO postgres;

--
-- TOC entry 5171 (class 0 OID 0)
-- Dependencies: 224
-- Name: job_seeker_profiles_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.job_seeker_profiles_id_seq OWNED BY public.job_seeker_profiles.id;


--
-- TOC entry 229 (class 1259 OID 24696)
-- Name: jobs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.jobs (
    id bigint NOT NULL,
    company_id bigint NOT NULL,
    posted_by bigint NOT NULL,
    title character varying(250) NOT NULL,
    description text NOT NULL,
    job_type character varying(30) NOT NULL,
    sector character varying(30) NOT NULL,
    category character varying(100),
    location character varying(150),
    state character varying(100),
    is_remote boolean DEFAULT false NOT NULL,
    salary_min numeric(12,2),
    salary_max numeric(12,2),
    eligibility text,
    application_url text,
    source_url text,
    application_deadline date,
    status character varying(30) DEFAULT 'draft'::character varying NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    required_skills text[] DEFAULT ARRAY[]::text[] NOT NULL,
    published_at timestamp with time zone,
    CONSTRAINT chk_job_salary_range CHECK (((salary_min IS NULL) OR (salary_max IS NULL) OR (salary_min <= salary_max))),
    CONSTRAINT jobs_job_type_check CHECK (((job_type)::text = ANY ((ARRAY['full_time'::character varying, 'part_time'::character varying, 'contract'::character varying, 'internship'::character varying])::text[]))),
    CONSTRAINT jobs_sector_check CHECK (((sector)::text = ANY ((ARRAY['private'::character varying, 'government'::character varying])::text[]))),
    CONSTRAINT jobs_status_check CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'published'::character varying, 'closed'::character varying, 'suspended'::character varying])::text[])))
);
ALTER TABLE ONLY public.jobs ALTER COLUMN id SET (pg_attver=30731256);
ALTER TABLE ONLY public.jobs ALTER COLUMN company_id SET (pg_attver=30731256);
ALTER TABLE ONLY public.jobs ALTER COLUMN posted_by SET (pg_attver=30731256);
ALTER TABLE ONLY public.jobs ALTER COLUMN title SET (pg_attver=30731256);
ALTER TABLE ONLY public.jobs ALTER COLUMN description SET (pg_attver=30731256);
ALTER TABLE ONLY public.jobs ALTER COLUMN job_type SET (pg_attver=30731256);
ALTER TABLE ONLY public.jobs ALTER COLUMN sector SET (pg_attver=30731256);
ALTER TABLE ONLY public.jobs ALTER COLUMN category SET (pg_attver=30731256);
ALTER TABLE ONLY public.jobs ALTER COLUMN location SET (pg_attver=30731256);
ALTER TABLE ONLY public.jobs ALTER COLUMN state SET (pg_attver=30731256);
ALTER TABLE ONLY public.jobs ALTER COLUMN is_remote SET (pg_attver=30731256);
ALTER TABLE ONLY public.jobs ALTER COLUMN salary_min SET (pg_attver=30731256);
ALTER TABLE ONLY public.jobs ALTER COLUMN salary_max SET (pg_attver=30731256);
ALTER TABLE ONLY public.jobs ALTER COLUMN eligibility SET (pg_attver=30731256);
ALTER TABLE ONLY public.jobs ALTER COLUMN application_url SET (pg_attver=30731256);
ALTER TABLE ONLY public.jobs ALTER COLUMN source_url SET (pg_attver=30731256);
ALTER TABLE ONLY public.jobs ALTER COLUMN application_deadline SET (pg_attver=30731256);
ALTER TABLE ONLY public.jobs ALTER COLUMN status SET (pg_attver=30731256);
ALTER TABLE ONLY public.jobs ALTER COLUMN created_at SET (pg_attver=30731256);
ALTER TABLE ONLY public.jobs ALTER COLUMN updated_at SET (pg_attver=30731256);
ALTER TABLE ONLY public.jobs ALTER COLUMN required_skills SET (pg_attver=31287328);
ALTER TABLE ONLY public.jobs ALTER COLUMN published_at SET (pg_attver=32117344);


ALTER TABLE public.jobs OWNER TO postgres;

--
-- TOC entry 228 (class 1259 OID 24695)
-- Name: jobs_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.jobs_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.jobs_id_seq OWNER TO postgres;

--
-- TOC entry 5172 (class 0 OID 0)
-- Dependencies: 228
-- Name: jobs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.jobs_id_seq OWNED BY public.jobs.id;


--
-- TOC entry 233 (class 1259 OID 32771)
-- Name: saved_jobs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.saved_jobs (
    id bigint NOT NULL,
    user_id bigint NOT NULL,
    job_id bigint NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.saved_jobs ALTER COLUMN id SET (pg_attver=31436832);
ALTER TABLE ONLY public.saved_jobs ALTER COLUMN user_id SET (pg_attver=31436832);
ALTER TABLE ONLY public.saved_jobs ALTER COLUMN job_id SET (pg_attver=31436832);
ALTER TABLE ONLY public.saved_jobs ALTER COLUMN created_at SET (pg_attver=31436832);


ALTER TABLE public.saved_jobs OWNER TO postgres;

--
-- TOC entry 232 (class 1259 OID 32770)
-- Name: saved_jobs_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.saved_jobs ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.saved_jobs_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- TOC entry 220 (class 1259 OID 24578)
-- Name: users; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.users (
    id bigint NOT NULL,
    full_name character varying(150) NOT NULL,
    email character varying(320) NOT NULL,
    password_hash text NOT NULL,
    role character varying(30) DEFAULT 'job_seeker'::character varying NOT NULL,
    is_email_verified boolean DEFAULT false NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    login_count integer DEFAULT 0 NOT NULL,
    last_login_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT users_login_count_check CHECK ((login_count >= 0)),
    CONSTRAINT users_role_check CHECK (((role)::text = ANY ((ARRAY['job_seeker'::character varying, 'employer'::character varying, 'government_editor'::character varying, 'admin'::character varying])::text[])))
);
ALTER TABLE ONLY public.users ALTER COLUMN id SET (pg_attver=30377120);
ALTER TABLE ONLY public.users ALTER COLUMN full_name SET (pg_attver=30377120);
ALTER TABLE ONLY public.users ALTER COLUMN email SET (pg_attver=30377120);
ALTER TABLE ONLY public.users ALTER COLUMN password_hash SET (pg_attver=30377120);
ALTER TABLE ONLY public.users ALTER COLUMN role SET (pg_attver=30377120);
ALTER TABLE ONLY public.users ALTER COLUMN is_email_verified SET (pg_attver=30377120);
ALTER TABLE ONLY public.users ALTER COLUMN is_active SET (pg_attver=30377120);
ALTER TABLE ONLY public.users ALTER COLUMN login_count SET (pg_attver=30377120);
ALTER TABLE ONLY public.users ALTER COLUMN last_login_at SET (pg_attver=30377120);
ALTER TABLE ONLY public.users ALTER COLUMN created_at SET (pg_attver=30377120);
ALTER TABLE ONLY public.users ALTER COLUMN updated_at SET (pg_attver=30377120);


ALTER TABLE public.users OWNER TO postgres;

--
-- TOC entry 219 (class 1259 OID 24577)
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.users_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.users_id_seq OWNER TO postgres;

--
-- TOC entry 5173 (class 0 OID 0)
-- Dependencies: 219
-- Name: users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.users_id_seq OWNED BY public.users.id;


--
-- TOC entry 4941 (class 2604 OID 32842)
-- Name: admin_audit_logs id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.admin_audit_logs ALTER COLUMN id SET DEFAULT nextval('public.admin_audit_logs_id_seq'::regclass);


--
-- TOC entry 4921 (class 2604 OID 24673)
-- Name: companies id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.companies ALTER COLUMN id SET DEFAULT nextval('public.companies_id_seq'::regclass);


--
-- TOC entry 4907 (class 2604 OID 24610)
-- Name: email_otp_verifications id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.email_otp_verifications ALTER COLUMN id SET DEFAULT nextval('public.email_otp_verifications_id_seq'::regclass);


--
-- TOC entry 4931 (class 2604 OID 24742)
-- Name: email_outbox id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.email_outbox ALTER COLUMN id SET DEFAULT nextval('public.email_outbox_id_seq'::regclass);


--
-- TOC entry 4914 (class 2604 OID 24648)
-- Name: job_seeker_profiles id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.job_seeker_profiles ALTER COLUMN id SET DEFAULT nextval('public.job_seeker_profiles_id_seq'::regclass);


--
-- TOC entry 4925 (class 2604 OID 24699)
-- Name: jobs id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.jobs ALTER COLUMN id SET DEFAULT nextval('public.jobs_id_seq'::regclass);


--
-- TOC entry 4900 (class 2604 OID 24581)
-- Name: users id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users ALTER COLUMN id SET DEFAULT nextval('public.users_id_seq'::regclass);


--
-- TOC entry 5001 (class 2606 OID 32853)
-- Name: admin_audit_logs admin_audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.admin_audit_logs
    ADD CONSTRAINT admin_audit_logs_pkey PRIMARY KEY (id);


--
-- TOC entry 4974 (class 2606 OID 24687)
-- Name: companies companies_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.companies
    ADD CONSTRAINT companies_pkey PRIMARY KEY (id);


--
-- TOC entry 4968 (class 2606 OID 24643)
-- Name: email_otp_rate_limits email_otp_rate_limits_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.email_otp_rate_limits
    ADD CONSTRAINT email_otp_rate_limits_pkey PRIMARY KEY (email, purpose);


--
-- TOC entry 4963 (class 2606 OID 24626)
-- Name: email_otp_verifications email_otp_verifications_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.email_otp_verifications
    ADD CONSTRAINT email_otp_verifications_pkey PRIMARY KEY (id);


--
-- TOC entry 4986 (class 2606 OID 24762)
-- Name: email_outbox email_outbox_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.email_outbox
    ADD CONSTRAINT email_outbox_pkey PRIMARY KEY (id);


--
-- TOC entry 4997 (class 2606 OID 32813)
-- Name: job_applications job_applications_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.job_applications
    ADD CONSTRAINT job_applications_pkey PRIMARY KEY (id);


--
-- TOC entry 4970 (class 2606 OID 24661)
-- Name: job_seeker_profiles job_seeker_profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.job_seeker_profiles
    ADD CONSTRAINT job_seeker_profiles_pkey PRIMARY KEY (id);


--
-- TOC entry 4972 (class 2606 OID 24663)
-- Name: job_seeker_profiles job_seeker_profiles_user_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.job_seeker_profiles
    ADD CONSTRAINT job_seeker_profiles_user_id_key UNIQUE (user_id);


--
-- TOC entry 4984 (class 2606 OID 24722)
-- Name: jobs jobs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.jobs
    ADD CONSTRAINT jobs_pkey PRIMARY KEY (id);


--
-- TOC entry 4992 (class 2606 OID 32780)
-- Name: saved_jobs saved_jobs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.saved_jobs
    ADD CONSTRAINT saved_jobs_pkey PRIMARY KEY (id);


--
-- TOC entry 4966 (class 2606 OID 24628)
-- Name: email_otp_verifications uq_email_otp_email_purpose; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.email_otp_verifications
    ADD CONSTRAINT uq_email_otp_email_purpose UNIQUE (email, purpose);


--
-- TOC entry 4999 (class 2606 OID 32815)
-- Name: job_applications uq_job_applications_user_job; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.job_applications
    ADD CONSTRAINT uq_job_applications_user_job UNIQUE (user_id, job_id);


--
-- TOC entry 4994 (class 2606 OID 32782)
-- Name: saved_jobs uq_saved_jobs_user_job; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.saved_jobs
    ADD CONSTRAINT uq_saved_jobs_user_job UNIQUE (user_id, job_id);


--
-- TOC entry 4959 (class 2606 OID 24605)
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- TOC entry 4961 (class 2606 OID 24603)
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- TOC entry 5002 (class 1259 OID 32859)
-- Name: idx_admin_audit_logs_created_at; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_admin_audit_logs_created_at ON public.admin_audit_logs USING btree (created_at DESC);


--
-- TOC entry 5003 (class 1259 OID 32860)
-- Name: idx_admin_audit_logs_target; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_admin_audit_logs_target ON public.admin_audit_logs USING btree (target_type, target_id);


--
-- TOC entry 4975 (class 1259 OID 24693)
-- Name: idx_companies_owner; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_companies_owner ON public.companies USING btree (owner_user_id);


--
-- TOC entry 4976 (class 1259 OID 24694)
-- Name: idx_companies_verification; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_companies_verification ON public.companies USING btree (verification_status);


--
-- TOC entry 4977 (class 1259 OID 32861)
-- Name: idx_companies_verification_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_companies_verification_status ON public.companies USING btree (verification_status);


--
-- TOC entry 4964 (class 1259 OID 24629)
-- Name: idx_email_otp_expiry; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_email_otp_expiry ON public.email_otp_verifications USING btree (expires_at);


--
-- TOC entry 4987 (class 1259 OID 24763)
-- Name: idx_email_outbox_pending; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_email_outbox_pending ON public.email_outbox USING btree (status, next_attempt_at);


--
-- TOC entry 4988 (class 1259 OID 24764)
-- Name: idx_email_outbox_processing; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_email_outbox_processing ON public.email_outbox USING btree (status, processing_started_at);


--
-- TOC entry 4995 (class 1259 OID 32826)
-- Name: idx_job_applications_user_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_job_applications_user_id ON public.job_applications USING btree (user_id);


--
-- TOC entry 4978 (class 1259 OID 24733)
-- Name: idx_jobs_company; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_jobs_company ON public.jobs USING btree (company_id);


--
-- TOC entry 4979 (class 1259 OID 24737)
-- Name: idx_jobs_deadline; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_jobs_deadline ON public.jobs USING btree (application_deadline);


--
-- TOC entry 4980 (class 1259 OID 24734)
-- Name: idx_jobs_posted_by; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_jobs_posted_by ON public.jobs USING btree (posted_by);


--
-- TOC entry 4981 (class 1259 OID 24736)
-- Name: idx_jobs_sector; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_jobs_sector ON public.jobs USING btree (sector);


--
-- TOC entry 4982 (class 1259 OID 24735)
-- Name: idx_jobs_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_jobs_status ON public.jobs USING btree (status);


--
-- TOC entry 4989 (class 1259 OID 32794)
-- Name: idx_saved_jobs_job_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_saved_jobs_job_id ON public.saved_jobs USING btree (job_id);


--
-- TOC entry 4990 (class 1259 OID 32793)
-- Name: idx_saved_jobs_user_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_saved_jobs_user_id ON public.saved_jobs USING btree (user_id);


--
-- TOC entry 4957 (class 1259 OID 32862)
-- Name: idx_users_role_active; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_users_role_active ON public.users USING btree (role, is_active);


--
-- TOC entry 5013 (class 2606 OID 32854)
-- Name: admin_audit_logs admin_audit_logs_admin_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.admin_audit_logs
    ADD CONSTRAINT admin_audit_logs_admin_user_id_fkey FOREIGN KEY (admin_user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- TOC entry 5005 (class 2606 OID 24688)
-- Name: companies companies_owner_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.companies
    ADD CONSTRAINT companies_owner_user_id_fkey FOREIGN KEY (owner_user_id) REFERENCES public.users(id);


--
-- TOC entry 5006 (class 2606 OID 32833)
-- Name: companies companies_verified_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.companies
    ADD CONSTRAINT companies_verified_by_fkey FOREIGN KEY (verified_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- TOC entry 5011 (class 2606 OID 32821)
-- Name: job_applications job_applications_job_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.job_applications
    ADD CONSTRAINT job_applications_job_id_fkey FOREIGN KEY (job_id) REFERENCES public.jobs(id) ON DELETE CASCADE;


--
-- TOC entry 5012 (class 2606 OID 32816)
-- Name: job_applications job_applications_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.job_applications
    ADD CONSTRAINT job_applications_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- TOC entry 5004 (class 2606 OID 24664)
-- Name: job_seeker_profiles job_seeker_profiles_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.job_seeker_profiles
    ADD CONSTRAINT job_seeker_profiles_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- TOC entry 5007 (class 2606 OID 24723)
-- Name: jobs jobs_company_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.jobs
    ADD CONSTRAINT jobs_company_id_fkey FOREIGN KEY (company_id) REFERENCES public.companies(id);


--
-- TOC entry 5008 (class 2606 OID 24728)
-- Name: jobs jobs_posted_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.jobs
    ADD CONSTRAINT jobs_posted_by_fkey FOREIGN KEY (posted_by) REFERENCES public.users(id);


--
-- TOC entry 5009 (class 2606 OID 32788)
-- Name: saved_jobs saved_jobs_job_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.saved_jobs
    ADD CONSTRAINT saved_jobs_job_id_fkey FOREIGN KEY (job_id) REFERENCES public.jobs(id) ON DELETE CASCADE;


--
-- TOC entry 5010 (class 2606 OID 32783)
-- Name: saved_jobs saved_jobs_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.saved_jobs
    ADD CONSTRAINT saved_jobs_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


-- Completed on 2026-12-06 17:52:31

--
-- PostgreSQL database dump complete
--

\unrestrict kkbIObr5gBd2KsgEepN2FNEPBM4HJEk3hLE58aOhR8YIm00knh4IBvVTQQxaw5B

