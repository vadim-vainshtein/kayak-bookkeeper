-- Учебные данные для EXPLAIN ANALYZE. Запускать только в отдельной базе explain_lab.
\set ON_ERROR_STOP on
select current_database() = 'explain_lab' as is_lab \gset
\if :is_lab
\else
  \echo 'Остановлено: подключитесь к базе explain_lab'
  \quit
\endif

drop table if exists payments, charges, people;

create table people (
    id bigserial primary key, full_name varchar(255) not null, active boolean not null default true
);
create table charges (
    id bigserial primary key, person_id bigint not null references people(id), type varchar(30) not null,
    amount bigint not null check (amount > 0), charged_at date not null, description varchar(1000)
);
create table payments (
    id bigserial primary key, person_id bigint not null references people(id), amount bigint not null check (amount > 0),
    paid_at date not null, method varchar(20) not null, note varchar(1000)
);

select setseed(0.42);

insert into people (full_name) select 'Гребец ' || n from generate_series(1, 5000) n;

-- 1 000 000 начислений за 5 лет. Примерно 30 % приходится на человека с id = 1.
insert into charges (person_id, type, amount, charged_at, description)
select case when random() < 0.3 then 1 else 1 + floor(random() * 5000)::bigint end,
       'MANUAL', 500 + floor(random() * 9500)::bigint,
       date '2022-01-01' + floor(random() * 1826)::int, 'Тренировка ' || n
from generate_series(1, 1000000) n;

-- 500 000 платежей за те же 5 лет.
insert into payments (person_id, amount, paid_at, method)
select 1 + floor(random() * 5000)::bigint, 500 + floor(random() * 9500)::bigint,
       date '2022-01-01' + floor(random() * 1826)::int,
       (array['CASH', 'TRANSFER', 'OTHER'])[1 + floor(random() * 3)::int]
from generate_series(1, 500000) n;

vacuum analyze;
select (select count(*) from people) as people, (select count(*) from charges) as charges,
       (select count(*) from payments) as payments;
