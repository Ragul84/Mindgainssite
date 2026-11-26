"""Narrow whole-stem rules. Unmatched wording remains unverified."""
import re
from fractions import Fraction
from math import gcd, lcm
N = r'(\d+(?:\.\d+)?)'
RULES = [
    (rf'(?:find |what is )?{N}% of {N}',lambda a,b:a*b/100),
    (rf'(?:find (?:the )?|what is (?:the )?)?hcf of {N} and {N}',lambda a,b:gcd(int(a),int(b)) if a.denominator==b.denominator==1 else None),
    (rf'(?:find (?:the )?|what is (?:the )?)?lcm of {N} and {N}',lambda a,b:lcm(int(a),int(b)) if a.denominator==b.denominator==1 else None),
    (rf'(?:find (?:the )?|what is (?:the )?)?average of {N} and {N}',lambda a,b:(a+b)/2),
    (rf'simple interest on (?:₹|rs\.?)\s*{N} at {N}% (?:per year|per annum) for {N} years(?: is)?',lambda p,r,t:p*r*t/100),
    (rf'(?:find |what is )?the area of a rectangle (?:of|with) length {N} cm and (?:width|breadth) {N} cm',lambda a,b:a*b),
    (rf'a train travels {N} km in {N} hours?\. what is its (?:average )?speed in km/h',lambda d,t:d/t if t else None),
    (rf'a force of {N} n acts on a mass of {N} kg\. find the acceleration in m/s²',lambda f,m:f/m if m else None),
    (rf'if {N}x\s*\+\s*{N}\s*=\s*{N}, find x',lambda a,b,c:(c-b)/a if a else None),
    (rf'a can complete a work in {N} days and b in {N} days\. in how many days can they complete it together',lambda a,b:a*b/(a+b) if a and b else None),
    (rf'the cost price is ₹{N} and the selling price is ₹{N}\. find the profit percentage',lambda c,s:(s-c)*100/c if c and s>=c else None),
    (rf'two numbers are in the ratio {N}\s*:\s*{N} and their sum is {N}\. find the smaller number',lambda a,b,t:min(a,b)*t/(a+b) if a+b else None),
    (rf'a person is {N} years old\. how old will they be in {N} years',lambda a,b:a+b),
    (rf'a bag contains {N} red balls and {N} blue balls\. what is the probability of drawing a red ball',lambda r,b:r/(r+b) if r+b else None),
    (rf'find the compound interest on ₹{N} at {N}% per annum compounded annually for {N} years',lambda p,r,t:p*((1+r/100)**int(t)-1) if t.denominator==1 and t<=100 else None),
]
def check(stem, options, key):
    stem=re.sub(r'(?<=\d),(?=\d{3}\b)','',stem.strip().lower()).rstrip('?:. ')
    for pattern, solve in RULES:
        match=re.fullmatch(pattern,stem)
        if match:
            expected=solve(*(Fraction(n) for n in match.groups()))
            if expected is None: return None
            values=[]
            for option in options:
                text=re.sub(r'^(?:₹|rs\.?)\s*','',str(option).lower().strip()).replace(',','')
                try: values.append(Fraction(text))
                except (ValueError,ZeroDivisionError): return None
            if values.count(expected)!=1 or not 0<=key<len(values) or values[key]!=expected:
                return ('MISMATCH',str(expected))
            return ('MATCH',str(expected))
    return None
