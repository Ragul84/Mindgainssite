#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../..'),dir=path.join(root,'assets/quiz-data/ncertv2/maths/class12');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
function I(question,answer,wrong,explanation,difficulty='medium'){
 const options=[String(answer),...wrong.map(String)];if(new Set(options).size!==4)throw Error(`Duplicate option: ${question}`);
 const shift=parseInt(hash(question).slice(0,2),16)%4,shuffled=options.slice(shift).concat(options.slice(0,shift));
 return{id:`ncq_${hash(question).slice(0,12)}`,question,options:shuffled,answer_index:shuffled.indexOf(String(answer)),explanation,difficulty,qa:'new_maths_ncert_pdf'};
}
const questions=[
I('If P(A intersection B)=1/5 and P(B)=1/2, find P(A given B).','2/5',['1/5','1/2','2/3'],'Conditional probability is P(A intersection B)/P(B) = (1/5)/(1/2) = 2/5.'),
I('Three fair coins are tossed. Given that the first coin is a tail, what is the probability of getting at least two heads?','1/4',['1/8','1/2','3/4'],'With the first coin fixed as T, the four equally likely outcomes are THH, THT, TTH and TTT. Only THH has at least two heads.'),
I('Events A and B are independent, with P(A)=3/10 and P(B)=2/5. Find P(A intersection B).','3/25',['1/5','7/10','3/10'],'For independent events, P(A intersection B)=P(A)P(B)=(3/10)(2/5)=3/25.'),
I('If P(A intersection B)=1/5 and P(B)=1/2, calculate P(A given B).','2/5',['1/5','1/2','3/5'],'Use P(A|B)=P(A intersection B)/P(B)=(1/5)/(1/2)=2/5.'),
I('Given P(A)=2/3 and P(B given A)=3/4, find P(A intersection B).','1/2',['1/4','2/3','3/4'],'The multiplication rule gives P(A intersection B)=P(A)P(B|A)=(2/3)(3/4)=1/2.'),
I('If P(E given F)=3/7, find P(not E given F).','4/7',['3/7','1/7','6/7'],'An event and its complement have conditional probabilities summing to 1, so the answer is 1-3/7=4/7.'),
I('One of two urns is selected with equal probability. Urn A has 2 red and 3 blue balls; urn B has 4 red and 1 blue. Find the probability of drawing a red ball.','3/5',['1/2','2/5','4/5'],'By total probability: (1/2)(2/5)+(1/2)(4/5)=3/5.'),
I('Using the two-urn setup with equal selection chances, given that a red ball was drawn, find the probability it came from urn B.','2/3',['1/3','1/2','3/4'],'Bayes theorem gives [(1/2)(4/5)]/[3/5]=2/3.'),
I('Factory A makes 60% of items with a 1% defect rate; factory B makes 40% with a 3% defect rate. Find the probability a randomly selected item is defective.','9/500',['3/500','1/50','3/100'],'Total probability is (3/5)(1/100)+(2/5)(3/100)=9/500.'),
I('For the factory data with defect rates 1% and 3%, what is the probability a defective item came from factory B?','2/3',['1/3','3/5','4/5'],'Bayes theorem: [(2/5)(3/100)]/(9/500)=(3/250)/(9/500)=2/3.'),
I('A disease affects 1% of a population. A test is positive for 90% of diseased people and for 10% of healthy people. Given a positive result, find the probability the person has the disease.','1/12',['1/10','1/9','9/10'],'Bayes theorem gives (0.01×0.90)/[(0.01×0.90)+(0.99×0.10)]=0.009/0.108=1/12.'),
I('If P(A)=1/2 and P(B)=1/3 and A,B are independent, find P(A union B).','2/3',['1/2','5/6','1/6'],'P(A union B)=P(A)+P(B)-P(A intersection B)=1/2+1/3-1/6=2/3.'),
I('If P(A given B)=1/4 and P(B)=1/2, find P(A intersection B).','1/8',['1/4','1/2','1/6'],'Rearrange the conditional probability identity: P(A intersection B)=P(A|B)P(B)=1/8.'),
I('Two fair coins are tossed and X is the number of heads. Find P(X=1).','1/2',['1/4','3/4','1'],'The equally likely outcomes are HH, HT, TH, TT; exactly one head occurs in HT and TH.'),
I('For X equal to the number of heads in two fair coin tosses, find its expected value.','1',['1/2','3/2','2'],'The distribution is P(X=0)=1/4, P(X=1)=1/2, P(X=2)=1/4; E(X)=0/4+1/2+2/4=1.'),
I('For X equal to the number of heads in two fair coin tosses, find its variance.','1/2',['1/4','1','3/4'],'E(X^2)=0+1/2+4/4=3/2 and E(X)=1, so Var(X)=3/2-1^2=1/2.'),
I('A random variable X takes values 0, 1 and 2 with probabilities 1/4, 1/2 and 1/4. Find E(X).','1',['1/2','3/2','2'],'E(X)=sum xP(X=x)=0(1/4)+1(1/2)+2(1/4)=1.'),
I('A random variable X takes values -1, 0 and 1 with probabilities 1/4, 1/2 and 1/4. Find E(X^2).','1/2',['0','1/4','1'],'E(X^2)=(-1)^2(1/4)+0^2(1/2)+1^2(1/4)=1/2.'),
I('For a discrete random variable, what is the sum of the probabilities of all its possible values?','1',['0','The number of values','It depends on the mean'],'A probability distribution assigns probabilities to all outcomes, and their total is one.'),
I('If E(X)=3 and E(X^2)=11, find Var(X).','2',['4','8','14'],'Variance is E(X^2)-[E(X)]^2=11-9=2.'),
I('A binomial experiment has 5 independent trials and success probability 1/2. Find P(X=0).','1/32',['5/32','1/2','31/32'],'For zero successes, all five trials fail: (1/2)^5=1/32.'),
I('A binomial random variable has n=4 and success probability p=1/4. Find P(X=1).','27/64',['9/64','3/16','1/4'],'P(X=1)=C(4,1)(1/4)(3/4)^3=4×27/256=27/64.'),
I('For a binomial distribution with n=6 and p=1/3, find its mean.','2',['1','3','4'],'The mean of a binomial distribution is np=6(1/3)=2.'),
I('For a binomial distribution with n=8 and p=1/4, find its variance.','3/2',['2','1/2','3'],'Variance is npq=8(1/4)(3/4)=3/2.'),
I('A fair coin is tossed three times. What is the probability of at least one head?','7/8',['1/8','3/8','3/4'],'Use the complement: 1-P(no heads)=1-(1/2)^3=7/8.'),
I('For a binomial random variable with n=3 and p=1/2, find P(X=2).','3/8',['1/8','1/2','5/8'],'P(X=2)=C(3,2)(1/2)^2(1/2)=3/8.'),
I('A binomial variable has n=4 and p=1/4. Find the probability of no successes.','81/256',['27/256','1/4','175/256'],'P(X=0)=(1-p)^n=(3/4)^4=81/256.'),
I('If X has a binomial distribution with n=10 and p=0.2, what is the probability of success on each trial?','0.2',['0.02','0.8','2'],'The parameter p in a binomial distribution is the fixed success probability for each independent trial.'),
I('A binomial experiment has n=5 and p=0.4. Find P(X=5).','0.01024',['0.07776','0.0256','0.4'],'All five trials must succeed, so P(X=5)=0.4^5=0.01024.'),
I('For a binomial distribution with n=7 and p=0.3, find the expected number of successes.','2.1',['0.3','4.9','7.3'],'The binomial mean is np=7(0.3)=2.1.')
];
if(questions.length!==30)throw Error(`Expected 30 questions, got ${questions.length}`);
const c={n:13,slug:'probability',title:'Probability',questions,pdf:'lemh207.pdf'};
const bank={title:`Class 12 Maths: ${c.title}`,exam:'NCERT',subject:'maths',topic:c.title,chapter:13,cls:12,redis_key:'quiz:ncertv2:maths:class12:ch13-probability',source:'Original MindGains practice based on NCERT Mathematics Part II, Class XII, Reprint 2026-27, Chapter 13 (Probability; official chapter PDF https://ncert.nic.in/textbook/pdf/lemh207.pdf). Not previous-year questions.',questions};
fs.writeFileSync(path.join(dir,'probability.json'),JSON.stringify(bank,null,2)+'\n');
const manifestFile=path.join(root,'scripts/data/ncert-chapters/maths-class12.json'),manifest=JSON.parse(fs.readFileSync(manifestFile,'utf8'));
manifest.chapters=manifest.chapters.filter(x=>x.n!==13);manifest.chapters.push({n:13,slug:c.slug,title:c.title,summary:'Use conditional probability, the multiplication rule, independence and Bayes theorem, then work with discrete random variables and binomial distributions.',facts:['For P(B)>0, P(A|B)=P(A intersection B)/P(B).','The multiplication rule gives P(A intersection B)=P(A)P(B|A).','For independent events, P(A intersection B)=P(A)P(B).','For a discrete random variable, its mean is sum xP(X=x) and its variance is E(X^2)-[E(X)]^2.','For X~Binomial(n,p), P(X=r)=C(n,r)p^r(1-p)^(n-r), with mean np and variance np(1-p).']});manifest.chapters.sort((a,b)=>a.n-b.n);fs.writeFileSync(manifestFile,JSON.stringify(manifest,null,2)+'\n');
console.log('Wrote 30 original questions and Class 12 Probability metadata.');
