import React, { useRef } from 'react';
import { View, Text, Image, StyleSheet, Dimensions, TouchableOpacity } from 'react-native';
import Swiper from 'react-native-swiper';
import { useNavigation } from '@react-navigation/native';

const { width } = Dimensions.get('window');

export default function Onboarding() {
  const navigation = useNavigation();
  const swiperRef = useRef(null);

  const slides = [
    {
      image: require('../../assets/onboard1.png'),
      title: 'Post Your Car Issues',
      desc: 'Describe your car problems and get help instantly.',
    },
    {
      image: require('../../assets/onboard2.png'),
      title: 'Mechanics Place Bids',
      desc: 'Top mechanics will give you price estimates.',
    },
    {
      image: require('../../assets/onboard3.png'),
      title: 'Nearby Workshops',
      desc: 'Find the best workshops within 10–15 km.',
    },
  ];

  const handleNext = (index) => {
    if (index === slides.length - 1) {
      navigation.replace('Login');
    } else {
      swiperRef.current.scrollBy(1);
    }
  };

  return (
    <Swiper
      ref={swiperRef}
      loop={false}
      showsButtons={false}
      activeDotColor="#22C55E"
    >
      {slides.map((slide, index) => (
        <View key={index} style={styles.slide}>
          <Image source={slide.image} style={styles.image} resizeMode="contain" />

          <Text style={styles.title}>{slide.title}</Text>
          <Text style={styles.desc}>{slide.desc}</Text>

          <TouchableOpacity
            style={styles.button}
            onPress={() => handleNext(index)}
          >
            <Text style={styles.buttonText}>
              {index === slides.length - 1 ? 'Get Started' : 'Next'}
            </Text>
          </TouchableOpacity>
        </View>
      ))}
    </Swiper>
  );
}

const styles = StyleSheet.create({
  slide: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
  },
  image: {
    width: width * 0.7,
    height: width * 0.7,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#0F172A',
    marginTop: 20,
  },
  desc: {
    fontSize: 16,
    color: '#3B3B3B',
    textAlign: 'center',
    marginTop: 10,
  },
  button: {
    marginTop: 35,
    backgroundColor: '#22C55E',
    paddingVertical: 14,
    paddingHorizontal: 40,
    borderRadius: 30,
    elevation: 4,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
