import unittest
from math_checks import check

class Arithmetic(unittest.TestCase):
    def test_exact_wording(self):
        for stem,answer in [
            ('Find HCF of 40 and 48','8'),
            ('Find the LCM of 18 and 20.','180'),
            ('What is 12% of 90?','10.8'),
            ('Average of 6 and 9','7.5'),
            ('Simple interest on ₹1000 at 10% per year for 2 years is:','200'),
            ('Find the compound interest on ₹1000 at 10% per annum compounded annually for 2 years','210'),
            ('If 3x + 2 = 20, find x','6'),
            ('Two numbers are in the ratio 2:3 and their sum is 50. Find the smaller number','20'),
            ('A person is 12 years old. How old will they be in 7 years','19'),
            ('A can complete a work in 6 days and B in 3 days. In how many days can they complete it together','2'),
            ('A force of 10 N acts on a mass of 2 kg. Find the acceleration in m/s²','5'),
            ('A train travels 80 km in 2 hours. What is its average speed in km/h','40'),
            ('The cost price is ₹50 and the selling price is ₹70. Find the profit percentage','40'),
            ('A bag contains 4 red balls and 2 blue balls. What is the probability of drawing a red ball?','2/3'),
            ('Find the area of a rectangle with length 7 cm and breadth 6 cm','42'),
        ]:
            with self.subTest(stem=stem):
                self.assertEqual(check(stem,[answer,'0'],0)[0],'MATCH')
                self.assertEqual(check(stem,[answer,'0'],1)[0],'MISMATCH')
    def test_ambiguous_and_equivalent(self):
        self.assertIsNone(check('What is 12% of 90 rounded to the nearest integer?',['11','10'],0))
        self.assertEqual(check('What is 50% of 1?',['1/2','0.5'],0)[0],'MISMATCH')
if __name__=='__main__': unittest.main()
